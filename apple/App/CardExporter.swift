import CoreGraphics
import Foundation
import ImageIO
import SwiftUI
import UniformTypeIdentifiers
#if canImport(UIKit)
import UIKit
#elseif canImport(AppKit)
import AppKit
#endif

enum StationClipboard {
    @MainActor static func copy(_ text: String) {
        #if os(macOS)
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setString(text, forType: .string)
        #elseif os(iOS)
        UIPasteboard.general.string = text
        #endif
    }

    @MainActor static func copyPNG(_ data: Data) {
        #if os(macOS)
        NSPasteboard.general.clearContents()
        NSPasteboard.general.setData(data, forType: .png)
        #elseif os(iOS)
        if let image = UIImage(data: data) {
            UIPasteboard.general.image = image
        }
        #endif
    }
}

struct NounExportItem: Transferable, Sendable {
    enum Style: String, Sendable { case portrait, card }
    let roster: Roster
    let noun: Noun
    let style: Style

    var filename: String {
        style == .card ? "office-noun-day-\(noun.day)-card.png" : "office-noun-day-\(noun.day).png"
    }

    static var transferRepresentation: some TransferRepresentation {
        DataRepresentation(exportedContentType: .png) { item in
            let data = await MainActor.run { () -> Data? in
                switch item.style {
                case .portrait: CardExporter.portraitPNG(roster: item.roster, noun: item.noun, side: 1024)
                case .card: CardExporter.cardPNG(roster: item.roster, noun: item.noun)
                }
            }
            guard let data else { throw StationError.badCollection }
            return data
        }
        .suggestedFileName { $0.filename }
    }
}

@MainActor
private let exportCache: NSCache<NSString, NSData> = {
    let cache = NSCache<NSString, NSData>()
    cache.countLimit = 16
    return cache
}()

/// Renders crisp nearest-neighbor PNG portraits and framed collector cards lazily on demand.
enum CardExporter {
    static let fillPalette: [UInt32] = [0xffc446, 0x81ddc7, 0xff704e, 0xb8b8ef, 0x82baf2]

    @MainActor static func encodePNG(_ image: CGImage) -> Data? {
        let data = NSMutableData()
        guard let dest = CGImageDestinationCreateWithData(data, UTType.png.identifier as CFString, 1, nil) else {
            return nil
        }
        CGImageDestinationAddImage(dest, image, nil)
        guard CGImageDestinationFinalize(dest) else { return nil }
        return data as Data
    }

    @MainActor static func portraitPNG(roster: Roster, noun: Noun, side: Int = 1024) -> Data? {
        let key = "portrait-\(noun.day)-\(side)" as NSString
        if let cached = exportCache.object(forKey: key) { return cached as Data }
        guard let cg = roster.portrait(noun, side: side), let data = encodePNG(cg) else { return nil }
        exportCache.setObject(data as NSData, forKey: key)
        return data
    }

    @MainActor static func cardPNG(roster: Roster, noun: Noun) -> Data? {
        let key = "card-\(noun.day)" as NSString
        if let cached = exportCache.object(forKey: key) { return cached as Data }
        guard let portrait = roster.portrait(noun, side: 960) else { return nil }
        let width = 1080
        let height = 1350
        let fillHex = fillPalette[(noun.day - 1) % fillPalette.count]
        let view = NounExportCard(
            noun: noun,
            portrait: portrait,
            background: Color(rgb: fillHex),
            dateCaption: OfficeCalendar.caption(for: noun.day)
        )
        .frame(width: CGFloat(width), height: CGFloat(height))
        let renderer = ImageRenderer(content: view)
        renderer.scale = 1
        guard let rendered = renderer.cgImage, let data = encodePNG(rendered) else { return nil }
        exportCache.setObject(data as NSData, forKey: key)
        return data
    }

    @MainActor static func lessonShareText(_ lesson: Lesson, index: Int, count: Int) -> String {
        let heading = lesson.when.isEmpty
            ? "Office Noun School · Lesson \(index + 1) of \(count)"
            : "Office Noun School · Lesson \(index + 1) of \(count) (\(lesson.when))"
        return "\(heading)\n\(lesson.title)\n\n\(lesson.short)\n\nTry this: \(lesson.challenge)\nhttps://officenoun.xyz/tv/"
    }
}

private struct NounExportCard: View {
    let noun: Noun
    let portrait: CGImage
    let background: Color
    let dateCaption: String

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .center) {
                HStack(spacing: 14) {
                    Flag(height: 36)
                    Text("Office Noun")
                        .font(.system(size: 38, weight: .black, design: .rounded))
                        .foregroundStyle(Color.paper)
                }
                Spacer()
                Text(noun.isOriginal ? "ORIGINAL" : "DAILY ROSTER")
                    .font(.system(size: 20, weight: .bold, design: .monospaced))
                    .tracking(2.2)
                    .foregroundStyle(Color.gold)
            }
            .padding(.bottom, 34)

            ZStack(alignment: .bottom) {
                background
                Image(decorative: portrait, scale: 1)
                    .resizable()
                    .interpolation(.none)
                    .scaledToFit()
                    .padding(.horizontal, 58)
                    .padding(.bottom, 26)
                Rectangle().fill(Color.ink).frame(height: 26)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 820)
            .clipShape(RoundedRectangle(cornerRadius: 42, style: .continuous))
            .padding(.bottom, 42)

            Text(dateCaption.uppercased())
                .font(.system(size: 22, weight: .bold, design: .monospaced))
                .tracking(2.4)
                .foregroundStyle(Color.gold)
                .padding(.bottom, 10)
            HStack(alignment: .firstTextBaseline, spacing: 20) {
                Text("Day \(noun.day)")
                    .font(.system(size: 76, weight: .black, design: .rounded))
                    .foregroundStyle(Color.paper)
                Text(noun.department)
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                    .foregroundStyle(Color.surf)
            }
            Text(noun.traits)
                .font(.system(size: 30, weight: .medium, design: .rounded))
                .foregroundStyle(Color.silver)
                .lineLimit(2)
                .padding(.top, 10)
            Spacer(minLength: 0)
            HStack {
                Text("officenoun.xyz/day/\(noun.day)")
                    .font(.system(size: 22, weight: .medium, design: .monospaced))
                    .foregroundStyle(Color.silver.opacity(0.85))
                Spacer()
                Text("CC0 · EL SEGUNDO")
                    .font(.system(size: 20, weight: .bold, design: .monospaced))
                    .tracking(2)
                    .foregroundStyle(Color.silver.opacity(0.7))
            }
        }
        .padding(64)
        .background(Color.night)
    }
}
