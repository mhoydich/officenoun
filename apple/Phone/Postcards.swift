import SwiftUI

/// The rack by the way out. Thirty-six cards about El Segundo and how screens came to be, and they're free.
struct Postcards: View {
    let library: StationLibrary
    @State private var taken: Lesson?
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                HStack(alignment: .firstTextBaseline) {
                    Text("postcards").font(Look.bold(30, .title)).lineLimit(1).minimumScaleFactor(0.5).layoutPriority(1).accessibilityAddTraits(.isHeader)
                    Spacer()
                    Button { dismiss() } label: { Text("close").font(Look.medium(16)).foregroundStyle(Look.pencil).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle()) }.fixedSize()
                }
                Text("take as many as you like.").font(Look.medium(17)).foregroundStyle(Look.pencil)
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 14, alignment: .top), count: type.isAccessibilitySize ? 1 : 2), spacing: 20) {
                    ForEach(library.lessons) { card in
                        Button { taken = card } label: {
                            VStack(alignment: .leading, spacing: 7) {
                                if let picture = library.art("cards/" + card.card, maxPixels: 520) {
                                    Image(decorative: picture, scale: 1).resizable().scaledToFit().shadow(color: .black.opacity(0.25), radius: 4, x: 1, y: 3)
                                }
                                Text(card.title).font(Look.medium(15, .subheadline)).foregroundStyle(Look.ink).multilineTextAlignment(.leading)
                            }
                        }
                        .buttonStyle(Pressed())
                        .accessibilityLabel(card.title)
                    }
                }
                .padding(.top, 18)
            }
            .padding(.horizontal, 20)
            .padding(.top, 22)
            .padding(.bottom, 30)
        }
        .foregroundStyle(Look.ink)
        .background(Look.paper.ignoresSafeArea())
        .environment(\.colorScheme, .light)
        .sheet(item: $taken) { Postcard(card: $0, library: library).presentationBackground(Look.paper).presentationDragIndicator(.visible).presentationCornerRadius(6) }
    }
}

/// One card. The picture on one side, and the other side is further down.
private struct Postcard: View {
    let card: Lesson
    let library: StationLibrary

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if let picture = library.art("cards/" + card.card, maxPixels: 1250) {
                    Image(decorative: picture, scale: 1).resizable().scaledToFit().shadow(color: .black.opacity(0.3), radius: 9, x: 1, y: 6).padding(.bottom, 8)
                }
                VStack(alignment: .leading, spacing: 1) {
                    Text(card.title).font(Look.bold(26)).accessibilityAddTraits(.isHeader)
                    Text(card.when).font(Look.medium(16)).foregroundStyle(Look.pencil)
                }
                Text(card.short).font(Look.medium(18)).lineSpacing(2)
                Rectangle().fill(Look.ink.opacity(0.18)).frame(height: 1)
                Text(card.challenge).font(Look.medium(18)).foregroundStyle(Look.pencil).lineSpacing(2)
                if let page = URL(string: "https://elsegundo.xyz/university/") {
                    ShareLink(item: page, message: Text(card.title)) { Text("send it").font(Look.bold(17, .body)).foregroundStyle(Look.rust).frame(minHeight: 44).contentShape(Rectangle()) }
                }
            }
            .padding(.horizontal, 24)
            .padding(.vertical, 28)
        }
        .foregroundStyle(Look.ink)
        .background(Look.paper.ignoresSafeArea())
        .environment(\.colorScheme, .light)
    }
}
