// 用 macOS 內建的「翻譯」在本機把日文字幕翻成繁體中文，字幕不會上傳。
// 先到「系統設定 › 一般 › 語言與地區 › 翻譯語言」下載日文與繁體中文。
// 建置：xcrun swiftc -parse-as-library -target arm64-apple-macos26.0 tools/translate-srt.swift -o <執行檔>
// 用法：<執行檔> <日文.srt>...   結果寫在同一資料夾的「原檔名 中文.srt」，已存在的會略過。
import Foundation
import Translation

func replace(_ text: String, _ pattern: String, _ with: String = "") -> String {
    text.replacingOccurrences(of: pattern, with: with, options: .regularExpression)
}

@main struct TranslateSRT {
    static func main() async {
        let from = Locale.Language(identifier: "ja"), to = Locale.Language(identifier: "zh-Hant-TW")
        guard await LanguageAvailability().status(from: from, to: to) == .installed else {
            print("尚未下載翻譯語言：請到「系統設定 › 一般 › 語言與地區 › 翻譯語言」下載日文與繁體中文。")
            exit(2)
        }
        var failed = false
        var session = TranslationSession(installedSource: from, target: to)
        for path in CommandLine.arguments.dropFirst() where !path.hasSuffix(" 中文.srt") {
            let input = URL(fileURLWithPath: path)
            let output = input.deletingPathExtension().deletingLastPathComponent()
                .appendingPathComponent(input.deletingPathExtension().lastPathComponent + " 中文.srt")
            if FileManager.default.fileExists(atPath: output.path) { print("略過（已存在）：\(output.lastPathComponent)"); continue }
            do {
                let source = try String(contentsOf: input, encoding: .utf8).replacingOccurrences(of: "\r\n", with: "\n")
                var times: [String] = [], requests: [TranslationSession.Request] = []
                for block in source.components(separatedBy: "\n\n") {
                    let lines = block.components(separatedBy: "\n").filter { !$0.trimmingCharacters(in: .whitespaces).isEmpty }
                    guard let at = lines.firstIndex(where: { $0.contains("-->") }) else { continue }
                    var text = lines[(at + 1)...].joined(separator: " ")
                    text = replace(text, "<[^>]*>|\\{[^}]*\\}|&[lr]rm;")
                    text = replace(text, "[（(][ぁ-ゖゔァ-ヺー]+[）)]")          // 讀音
                    text = replace(text, "（(?:[^（）]|（[^（）]*）)*）")            // 說話者、音效
                    text = replace(text, "[♪♬～〜➡]").trimmingCharacters(in: .whitespaces)
                    if text.range(of: "[\\p{L}\\p{N}]", options: .regularExpression) == nil { continue }
                    requests.append(.init(sourceText: text, clientIdentifier: String(times.count)))
                    times.append(lines[at])
                }
                var result = [String](repeating: "", count: times.count)
                // 分段翻譯；系統翻譯偶爾會出錯，換新的工作階段重試。
                for start in stride(from: 0, to: requests.count, by: 100) {
                    let part = Array(requests[start..<min(start + 100, requests.count)])
                    var tries = 0
                    while true {
                        do {
                            for answer in try await session.translations(from: part) {
                                if let id = answer.clientIdentifier, let i = Int(id) { result[i] = answer.targetText.replacingOccurrences(of: "\n", with: " ") }
                            }
                            break
                        } catch {
                            tries += 1
                            if tries == 4 { throw error }
                            try await Task.sleep(for: .seconds(tries * 5))
                            session = TranslationSession(installedSource: from, target: to)
                        }
                    }
                }
                let body = times.indices.map { "\($0 + 1)\n\(times[$0])\n\(result[$0])\n" }.joined(separator: "\n")
                try body.write(to: output, atomically: true, encoding: .utf8)
                print("\(output.lastPathComponent)：\(times.count) 句")
            } catch { print("失敗：\(input.lastPathComponent)：\(error)"); failed = true }
        }
        if failed { exit(1) }
    }
}
