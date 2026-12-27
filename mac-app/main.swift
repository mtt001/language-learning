// 日劇日語學習室 — 以 WKWebView 顯示已發佈的學習網頁。
import AppKit
import AVFoundation
import WebKit

let home = URL(string: "https://mtt001.github.io/language-learning/")!

// WebKit 不會向網頁列出使用者下載的 Enhanced / Premium 聲音，
// 所以在 App 內用 AVSpeechSynthesizer 取代網頁的 speechSynthesis。
final class Speech: NSObject, AVSpeechSynthesizerDelegate {
    weak var web: WKWebView?
    private let synth = AVSpeechSynthesizer()
    private var ids: [ObjectIdentifier: Int] = [:]

    override init() { super.init(); synth.delegate = self }

    static func voicesJSON() -> String {
        let list = AVSpeechSynthesisVoice.speechVoices()
            .filter { !$0.identifier.contains("super-compact") && !$0.identifier.contains("siri") && !$0.identifier.contains("gryphon") }
            .map { ["name": $0.name, "lang": $0.language, "voiceURI": $0.identifier] }
        return String(data: try! JSONSerialization.data(withJSONObject: list), encoding: .utf8)!
    }

    // 網頁語速 1 對應系統預設。macOS 會壓縮差異，所以放大三倍：
    // 以 Kyoko (Enhanced) 實測，較慢約多 25%、慢速約多 65% 時間。
    static func nativeRate(_ rate: Double) -> Float {
        let base = Double(AVSpeechUtteranceDefaultSpeechRate)
        return Float(rate < 1 ? max(0.02, base * (1 - (1 - rate) * 3)) : min(1, base * (1 + (rate - 1) * 0.5)))
    }

    func handle(_ body: [String: Any]) {
        if body["cancel"] != nil { ids.removeAll(); synth.stopSpeaking(at: .immediate); return }
        guard let id = body["id"] as? Int, let text = body["text"] as? String else { return }
        let u = AVSpeechUtterance(string: text)
        let uri = body["voice"] as? String ?? ""
        u.voice = AVSpeechSynthesisVoice(identifier: uri) ?? AVSpeechSynthesisVoice(language: body["lang"] as? String ?? "ja-JP")
        u.rate = Speech.nativeRate(body["rate"] as? Double ?? 1)
        u.volume = Float(body["volume"] as? Double ?? 1)
        ids[ObjectIdentifier(u)] = id
        synth.speak(u)
    }

    private func send(_ u: AVSpeechUtterance, _ type: String, done: Bool = true) {
        guard let id = done ? ids.removeValue(forKey: ObjectIdentifier(u)) : ids[ObjectIdentifier(u)] else { return }
        DispatchQueue.main.async { self.web?.evaluateJavaScript("window.__speechEvent?.(\(id), '\(type)')") }
    }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didStart u: AVSpeechUtterance) { send(u, "start", done: false) }
    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) { send(u, "end") }

    static var script: String { """
    (() => {
      const voices = \(voicesJSON()).map(v => Object.freeze({...v, localService: true, default: false}));
      const live = new Map(); let next = 0;
      const post = m => webkit.messageHandlers.speech.postMessage(m);
      class Utterance extends EventTarget {
        constructor(text = '') { super(); Object.assign(this, {text, lang: '', voice: null, rate: 1, pitch: 1, volume: 1}); }
      }
      const fire = (u, type) => {
        const e = new Event(type); if (type === 'error') e.error = 'interrupted';
        u['on' + type]?.(e); u.dispatchEvent(e);
      };
      const synth = new EventTarget();
      Object.assign(synth, {
        getVoices: () => voices.slice(),
        speak(u) {
          const id = ++next; live.set(id, u);
          post({id, text: String(u.text), lang: u.lang, voice: u.voice?.voiceURI ?? '', rate: Number(u.rate), volume: Number(u.volume)});
        },
        cancel() {
          const old = [...live.values()]; live.clear();
          post({cancel: true});
          setTimeout(() => old.forEach(u => fire(u, 'error')));
        }
      });
      Object.defineProperty(synth, 'speaking', {get: () => live.size > 0});
      window.__speechEvent = (id, type) => {
        const u = live.get(id); if (!u) return;
        if (type !== 'start') live.delete(id);
        fire(u, type);
      };
      Object.defineProperty(window, 'speechSynthesis', {value: synth, configurable: true});
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {value: Utterance, configurable: true, writable: true});
    })();
    """ }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    let speech = Speech()
    var window: NSWindow!
    var web: WKWebView!

    func applicationDidFinishLaunching(_ note: Notification) {
        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        // 搭配 Info.plist 的 WKAppBoundDomains，讓 service worker 可離線使用。
        config.limitsNavigationsToAppBoundDomains = true
        config.userContentController.add(self, name: "print")
        config.userContentController.addUserScript(WKUserScript(
            source: "window.print = () => webkit.messageHandlers.print.postMessage(null);",
            injectionTime: .atDocumentStart, forMainFrameOnly: true))

        config.userContentController.add(self, name: "speech")
        config.userContentController.addUserScript(WKUserScript(
            source: Speech.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        speech.web = web
        web.allowsMagnification = true

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1376, height: 960),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "日劇日語學習室"
        window.minSize = NSSize(width: 390, height: 500)
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.center()
        window.setFrameAutosaveName("main")
        NSApp.mainMenu = makeMenu()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        web.load(URLRequest(url: home))
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    func makeMenu() -> NSMenu {
        let bar = NSMenu()
        func add(_ title: String, _ items: [NSMenuItem]) {
            let menu = NSMenu(title: title)
            items.forEach(menu.addItem)
            let holder = NSMenuItem()
            holder.submenu = menu
            bar.addItem(holder)
        }
        func item(_ title: String, _ action: Selector, _ key: String, _ target: AnyObject? = nil) -> NSMenuItem {
            let i = NSMenuItem(title: title, action: action, keyEquivalent: key)
            i.target = target
            return i
        }
        add("日劇日語學習室", [
            item("隱藏", #selector(NSApplication.hide(_:)), "h"), .separator(),
            item("結束", #selector(NSApplication.terminate(_:)), "q")])
        add("編輯", [
            item("剪下", #selector(NSText.cut(_:)), "x"), item("拷貝", #selector(NSText.copy(_:)), "c"),
            item("貼上", #selector(NSText.paste(_:)), "v"), item("全選", #selector(NSText.selectAll(_:)), "a")])
        add("顯示方式", [
            item("重新載入", #selector(reload), "r", self), .separator(),
            item("放大", #selector(zoomIn), "+", self), item("縮小", #selector(zoomOut), "-", self),
            item("實際大小", #selector(zoomReset), "0", self)])
        add("視窗", [
            item("縮到最小", #selector(NSWindow.performMiniaturize(_:)), "m"),
            item("關閉", #selector(NSWindow.performClose(_:)), "w")])
        return bar
    }

    @objc func reload() { if web.url == nil { web.load(URLRequest(url: home)) } else { web.reload() } }
    @objc func zoomIn() { web.pageZoom = min(web.pageZoom + 0.1, 2) }
    @objc func zoomOut() { web.pageZoom = max(web.pageZoom - 0.1, 0.5) }
    @objc func zoomReset() { web.pageZoom = 1 }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.name == "speech" {
            if let body = message.body as? [String: Any] { speech.handle(body) }
            return
        }
        let op = web.printOperation(with: .shared)
        op.view?.frame = web.bounds
        op.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil)
    }

    // 站外連結交給預設瀏覽器。
    func webView(_ w: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = action.request.url, ["http", "https"].contains(url.scheme ?? ""),
           action.targetFrame?.isMainFrame ?? true, url.host != home.host {
            NSWorkspace.shared.open(url)
            return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }

    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = action.request.url { NSWorkspace.shared.open(url) }
        return nil
    }

    // WKWebView 不會自己顯示選檔視窗與網頁的確認訊息，要由 App 提供。
    func webView(_ w: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        // 測試用：LL_SELFTEST_FILES=<以冒號分隔的檔案> 時直接交出檔案，不開視窗。
        let env = ProcessInfo.processInfo.environment
        if env["LL_SELFTEST"] != nil, let files = env["LL_SELFTEST_FILES"] {
            return completionHandler(files.split(separator: ":").map { URL(fileURLWithPath: String($0)) })
        }
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = true
        // 直接打開字幕資料夾；不存在時沿用系統上次的位置。
        let subtitles = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("語言學習/資料/字幕/完整台詞")
        if FileManager.default.fileExists(atPath: subtitles.path) { panel.directoryURL = subtitles }
        panel.beginSheetModal(for: window) { completionHandler($0 == .OK ? panel.urls : nil) }
        if let out = env["LL_SELFTEST_PANEL"] {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { try? panel.directoryURL?.path.write(toFile: out, atomically: true, encoding: .utf8) }
        }
    }

    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "好")
        alert.beginSheetModal(for: window) { _ in completionHandler() }
    }

    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "好")
        alert.addButton(withTitle: "取消")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled || (error as NSError).code == 102 { return }
        let alert = NSAlert()
        alert.messageText = "無法載入學習網頁"
        alert.informativeText = error.localizedDescription
        alert.addButton(withTitle: "再試一次")
        alert.addButton(withTitle: "關閉")
        alert.beginSheetModal(for: window) { if $0 == .alertFirstButtonReturn { self.web.load(URLRequest(url: home)) } }
    }

    // 測試用：LL_SELFTEST=<檔案> 時，載入後執行 LL_SELFTEST_JS 並寫出結果。
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        let env = ProcessInfo.processInfo.environment
        guard let out = env["LL_SELFTEST"], let js = env["LL_SELFTEST_JS"] else { return }
        web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { result in
            var text: String
            switch result {
            case .success(let v): text = "\(v)"
            case .failure(let e): text = "ERROR \(e)"
            }
            try? text.write(toFile: out, atomically: true, encoding: .utf8)
        }
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
