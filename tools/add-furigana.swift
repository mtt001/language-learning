// 為日文字幕加上讀音：漢字(かな)。只在本機執行，不需安裝任何套件。
// 用法：swift tools/add-furigana.swift <輸出資料夾> <字幕.srt>...
import Foundation
import CoreFoundation

// 斷詞工具常讀錯的劇中人名與用語。
let fixed = ["大門": "だいもん", "未知子": "みちこ", "城之内": "じょうのうち", "博美": "ひろみ",
             "蛭間": "ひるま", "神原": "かんばら", "海老名": "えびな", "加地": "かじ", "御意": "ぎょい",
             "１人": "ひとり", "２人": "ふたり"]

func fail(_ message: String) -> Never {
    FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
    exit(1)
}

let han = "[\\p{Han}々ヶ〆]"
let kana = "[ぁ-ゖゔァ-ヺー]"
func regex(_ pattern: String) -> NSRegularExpression { try! NSRegularExpression(pattern: pattern) }
func matches(_ r: NSRegularExpression, _ s: String) -> [NSTextCheckingResult] {
    r.matches(in: s, range: NSRange(location: 0, length: (s as NSString).length))
}
func has(_ pattern: String, _ s: String) -> Bool { s.range(of: pattern, options: .regularExpression) != nil }

// 不改動的部分：標籤、（說話者／音效）、字幕本身已給的讀音。
let keep = regex("<[^>]*>|\\{[^}]*\\}|&#?\\w+;|（(?:[^（）]|（[^（）]*）)*）"
    + "|(?:[０-９0-9]*\(han)+|[Ａ-Ｚａ-ｚA-Za-z０-９Ⅰ-ⅿ]+)(?:\\(\(kana)+\\)|（\(kana)+）)")
let given = regex("(\(han){2,})(?:\\((\(kana)+)\\)|（(\(kana)+)）)")

// 寫入前確認：在 git 工作目錄內時，輸出檔必須是被忽略的。
func git(_ folder: String, _ arguments: [String]) -> Int32 {
    let process = Process()
    process.executableURL = URL(fileURLWithPath: "/usr/bin/env")
    process.arguments = ["git", "-C", folder] + arguments
    process.standardOutput = FileHandle.nullDevice
    process.standardError = FileHandle.nullDevice
    do { try process.run() } catch { fail("無法執行 git，停止寫入。") }
    process.waitUntilExit()
    if process.terminationStatus == 127 { fail("找不到 git，停止寫入。") }
    return process.terminationStatus
}
func checkOutput(_ path: URL) {
    var folder = path.deletingLastPathComponent()
    var rest = [path.lastPathComponent]
    while !FileManager.default.fileExists(atPath: folder.path) {
        rest.insert(folder.lastPathComponent, at: 0)
        folder = folder.deletingLastPathComponent()
    }
    folder = folder.resolvingSymlinksInPath()
    if git(folder.path, ["rev-parse", "--is-inside-work-tree"]) != 0 { return }
    let target = rest.reduce(folder) { $0.appendingPathComponent($1) }.path
    if git(folder.path, ["check-ignore", "-q", "--", target]) != 0 {
        fail("拒絕寫入：\(target) 在 git 儲存庫內且未被忽略。字幕不可放進儲存庫。")
    }
}

func hiragana(_ s: String) -> String {
    String(String.UnicodeScalarView(s.unicodeScalars.map {
        (0x30A1...0x30F6).contains($0.value) ? Unicode.Scalar($0.value - 0x60)! : $0
    }))
}
// 比對送假名時，羅馬字轉換分不出的假名視為相同（一字對一字，位置不變）。
func loose(_ s: String) -> String {
    String(hiragana(s).map { ["ぢ": "じ", "づ": "ず", "を": "お"][$0] ?? $0 })
}

var annotated = 0, missed = 0
var glossary: [String: String] = [:]

// 把讀音只放在漢字上，送假名留在外面；對不齊就回傳 nil。
func place(_ surface: String, _ reading: String) -> String? {
    let runs = matches(regex("\(han)+|(?:(?!\(han)).)+"), surface).map { (surface as NSString).substring(with: $0.range) }
    let pattern = "^" + runs.map { has(han, $0) ? "(.+?)" : NSRegularExpression.escapedPattern(for: loose($0)) }.joined() + "$"
    let target = loose(reading)
    if let found = matches(regex(pattern), target).first {
        var group = 0
        return runs.map { run -> String in
            if !has(han, run) { return run }
            group += 1
            return "\(run)(\((reading as NSString).substring(with: found.range(at: group))))"
        }.joined()
    }
    return has("^[０-９0-9]+\(han)+$", surface) ? "\(surface)(\(reading))" : nil
}

func tokens(_ text: String) -> String {
    if !has(han, text) { return text }
    let source = text as NSString
    let tokenizer = CFStringTokenizerCreate(nil, text as CFString, CFRangeMake(0, source.length),
        kCFStringTokenizerUnitWordBoundary, Locale(identifier: "ja_JP") as CFLocale)
    var result = "", end = 0
    while !CFStringTokenizerAdvanceToNextToken(tokenizer).isEmpty {
        let range = CFStringTokenizerGetCurrentTokenRange(tokenizer)
        if range.location < end { continue }
        result += source.substring(with: NSRange(location: end, length: range.location - end))
        end = range.location + range.length
        let surface = source.substring(with: NSRange(location: range.location, length: range.length))
        if !has(han, surface) { result += surface; continue }
        var done: String?
        if let latin = CFStringTokenizerCopyCurrentTokenAttribute(tokenizer, kCFStringTokenizerAttributeLatinTranscription) as? String {
            // 轉換結果有時帶高低音記號（à、á、ǎ），先去掉。
            let plain = latin.decomposedStringWithCanonicalMapping.unicodeScalars.filter { ![0x300, 0x301, 0x30C].contains($0.value) }
            let reading = NSMutableString(string: String(String.UnicodeScalarView(plain)))
            CFStringTransform(reading, nil, kCFStringTransformLatinHiragana, false)
            if has("^[ぁ-ゖゔー]+$", reading as String) { done = place(surface, reading as String) }
        }
        if done == nil { missed += 1 } else { annotated += 1 }
        result += done ?? surface
    }
    return result + source.substring(from: end)
}

var namePattern: NSRegularExpression?
func useGlossary(_ readings: [String: String]) {
    glossary = readings
    let names = readings.keys.sorted { ($0.count, $0) > ($1.count, $1) }.map { NSRegularExpression.escapedPattern(for: $0) }
    namePattern = names.isEmpty ? nil : regex("(?<!\(han)|[０-９0-9])(?:\(names.joined(separator: "|")))")
}

// 人名等固定讀音（含字幕別處給過的兩字以上讀音）先處理，其餘交給斷詞。
func annotate(_ text: String) -> String {
    guard let namePattern else { return tokens(text) }
    let source = text as NSString
    var result = "", end = 0
    for found in matches(namePattern, text) {
        let name = source.substring(with: found.range)
        result += tokens(source.substring(with: NSRange(location: end, length: found.range.location - end)))
        result += "\(name)(\(glossary[name]!))"
        annotated += 1
        end = found.range.location + found.range.length
    }
    return result + tokens(source.substring(from: end))
}

func convert(_ line: String) -> String {
    let source = line as NSString
    var result = "", end = 0
    for found in matches(keep, line) {
        result += annotate(source.substring(with: NSRange(location: end, length: found.range.location - end)))
        result += source.substring(with: found.range)
        end = found.range.location + found.range.length
    }
    return result + annotate(source.substring(from: end))
}

let arguments = Array(CommandLine.arguments.dropFirst())
if arguments.count < 2 { fail("用法：swift tools/add-furigana.swift <輸出資料夾> <字幕.srt>...") }
let folder = URL(fileURLWithPath: arguments[0], isDirectory: true).standardizedFileURL
var inputs: [(URL, String)] = []
for path in arguments.dropFirst() {
    let input = URL(fileURLWithPath: path).standardizedFileURL
    let output = folder.appendingPathComponent(input.lastPathComponent)
    if output.resolvingSymlinksInPath() == input.resolvingSymlinksInPath() { fail("拒絕覆蓋原始字幕：\(input.path)") }
    if inputs.contains(where: { $0.0.lastPathComponent == input.lastPathComponent }) { fail("輸入檔名重複：\(input.lastPathComponent)") }
    checkOutput(output)
    // 以 Data 解碼，保留 BOM 與 CRLF。
    guard let data = try? Data(contentsOf: input), let text = String(bytes: data, encoding: .utf8) else {
        fail("無法以 UTF-8 讀取：\(input.path)")
    }
    let bom = data.starts(with: [0xEF, 0xBB, 0xBF]) && !text.hasPrefix("\u{FEFF}") ? "\u{FEFF}" : ""
    inputs.append((input, bom + text))
}
// 每一集用自己給過的讀音；其他集的讀音要至少兩集出現且一致才共用，避免把特殊讀法套到全部。
var own: [[String: String]] = [], seen: [String: [String: Int]] = [:]
for (_, text) in inputs {
    var readings: [String: String] = [:]
    for found in matches(given, text) {
        let source = text as NSString
        let reading = found.range(at: 2).location == NSNotFound ? found.range(at: 3) : found.range(at: 2)
        readings[source.substring(with: found.range(at: 1))] = source.substring(with: reading)
    }
    own.append(readings)
    for (word, reading) in readings { seen[word, default: [:]][reading, default: 0] += 1 }
}
let shared = seen.compactMapValues { $0.count == 1 && $0.first!.value >= 2 ? $0.first!.key : nil }

do { try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true) }
catch { fail("無法建立資料夾：\(folder.path)") }
for (index, (input, text)) in inputs.enumerated() {
    useGlossary(shared.merging(own[index]) { _, mine in mine }.merging(fixed) { _, known in known })
    annotated = 0
    missed = 0
    var cues = 0, inCue = false
    let lines = text.components(separatedBy: "\n").map { line -> String in
        if line.contains("-->") { cues += 1; inCue = true; return line }
        if line.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { inCue = false; return line }
        return inCue ? convert(line) : line
    }
    do { try Data(lines.joined(separator: "\n").utf8).write(to: folder.appendingPathComponent(input.lastPathComponent), options: .atomic) }
    catch { fail("寫入失敗：\(input.lastPathComponent)") }
    print("\(input.lastPathComponent): \(cues) 段字幕，標註 \(annotated) 詞，\(missed) 詞沒有讀音")
}
