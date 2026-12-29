import SwiftUI

/// The label on the wall, now you're near enough to read all of it.
struct Card: View {
    let picture: Picture
    let note: String?
    let onBack: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            VStack(alignment: .leading, spacing: 0) {
                Text(picture.name).font(Look.bold(picture.name.count > 30 ? 22 : picture.name.count > 18 ? 24 : 28)).foregroundStyle(Look.ink).lineLimit(3).minimumScaleFactor(0.7)
                let by = [picture.by.isEmpty ? nil : picture.by, picture.year.map(String.init)].compactMap(\.self).joined(separator: ", ")
                if !by.isEmpty { Text(by).font(Look.medium(19)).foregroundStyle(Look.pencil).lineLimit(2).minimumScaleFactor(0.7) }
            }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(.isHeader)
            if let words = picture.words {
                Text("“\(words)”").font(Look.medium(18)).foregroundStyle(Look.ink).lineLimit(4).minimumScaleFactor(0.8)
            }
            if let note {
                HStack(alignment: .top, spacing: 9) {
                    if let owl = Cast.owl?.standing { Image(decorative: owl, scale: 1).resizable().interpolation(.none).frame(width: 32, height: 32) }
                    Text(note).font(Look.medium(17)).foregroundStyle(Look.pencil).lineLimit(5).minimumScaleFactor(0.8).padding(.top, 5).accessibilityLabel("The owl says: \(note)")
                }
            }
            Rectangle().fill(Look.ink.opacity(0.18)).frame(height: 1)
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 22) { links; Spacer(minLength: 0); back }
                VStack(alignment: .leading, spacing: 4) { links; back }
            }
            .font(Look.bold(17, .body))
            .buttonStyle(Pressed())
            .tint(Look.rust)
            .foregroundStyle(Look.rust)
        }
        .padding(.horizontal, 18)
        .padding(.top, 13)
        .padding(.bottom, 5)
        .background { Rectangle().fill(Look.paper).shadow(color: .black.opacity(0.45), radius: 10, x: 1, y: 6) }
        .contentShape(Rectangle())
        .onTapGesture {} // it's not the wall
    }

    @ViewBuilder private var links: some View {
        if let site = picture.site { Link(destination: site) { Text("more of theirs").frame(minHeight: 44) }.accessibilityHint("Opens their own site") }
        // Our own page about it. The picture stays theirs.
        if let page = picture.page { ShareLink(item: page) { Text("send it").frame(minHeight: 44) }.accessibilityLabel("Send it to somebody") }
    }
    private var back: some View {
        Button(action: onBack) { Text("step back").foregroundStyle(Look.pencil).frame(minHeight: 44) }
    }
}
