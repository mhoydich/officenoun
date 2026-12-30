import SwiftUI

/// The five long ones lying on their sides, on top of the big paper one. Touch one and it comes out of the pile a little, and then the web has it.
/// Every one of those pages says we made a coin, so in the store's copy it takes you back to the short one instead.
struct Pile: View {
    let issue: Issue
    let much: CGFloat
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type

    private struct Book: Identifiable {
        let id: String, name: String, short: Int, paper: Color, ink: Color
        /// How far in it's been put down, and how long it is.
        let along: CGFloat, long: CGFloat
    }
    private static let books = [
        Book(id: "get-in", name: "where to get in", short: 3, paper: Stock.mint.paper, ink: Stock.blue, along: 8, long: 272),
        Book(id: "pathways", name: "2027 pathways", short: 5, paper: Stock.bright, ink: Stock.blue, along: 20, long: 256),
        Book(id: "nine-to-five", name: "the 9\u{2011}to\u{2011}5 desk", short: 7, paper: Stock.blue, ink: Stock.bright, along: 0, long: 292),
        Book(id: "squads", name: "squad goals 101", short: 9, paper: Stock.rose, ink: Stock.blue, along: 16, long: 280),
        Book(id: "exits", name: "where the exits are", short: 11, paper: Stock.red.paper, ink: Stock.bright, along: 4, long: 303)
    ]
    #if OFFICE_COIN
    private static func page(_ name: String) -> URL { URL(string: "https://officenoun.xyz/\(name)/")! }
    private func take<Name: View>(_ book: Book, @ViewBuilder name: () -> Name) -> some View {
        Link(destination: Self.page(book.id), label: name).accessibilityHint("opens the web")
    }
    #else
    private func take<Name: View>(_ book: Book, @ViewBuilder name: () -> Name) -> some View {
        Button { issue.wanted = book.short } label: { name() }.accessibilityHint("goes back to page \(book.short)")
    }
    #endif

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            GeometryReader { room in
                // There's somebody on top if there's room for him.
                let side = min(150, room.size.height - 8)
                if side > 70 {
                    Somebody(poses: issue.who("book")?.poses, side: side)
                        .frame(width: side, height: room.size.height, alignment: .bottomLeading).offset(x: min(270, room.size.width) - side * 0.72)
                }
            }
            .frame(minHeight: 12, idealHeight: 12)
            ForEach(Self.books) { book in
                take(book) {
                    Text(book.name).font(Look.bold(19 * much, .body)).multilineTextAlignment(.leading).lineLimit(type.isAccessibilitySize ? nil : 1).minimumScaleFactor(0.7)
                        .fixedSize(horizontal: false, vertical: true)
                        // They're thinner on the smallest phone there is, or the last of them's off the page.
                        .padding(.horizontal, 20).frame(maxWidth: .infinity, minHeight: type.isAccessibilitySize ? 44 : min(44, leaf.height * 0.075), alignment: .leading).fixedSize(horizontal: false, vertical: true)
                }
                .buttonStyle(Spine(paper: book.paper, ink: book.ink))
                .frame(width: min(book.long, leaf.width - Leaf.margin * 2 - book.along))
                .padding(.leading, book.along)
            }
            #if OFFICE_COIN
            Link(destination: Self.page("magazine")) {
                VStack(alignment: .leading, spacing: 2) {
                    Even { Text("there’s a paper one too. sixteen big pages, and you print it yourself.").small(much) }
                    Text("print the big one").font(Look.bold(19 * much, .body)).fixedSize(horizontal: false, vertical: true)
                }
                .padding(.top, 12).padding(.bottom, 14).frame(maxWidth: .infinity, alignment: .leading)
            }
            .buttonStyle(Flat())
            .accessibilityHint("opens the web")
            #endif
        }
    }
}

/// The back of a book, with a band near each end of it.
private struct Spine: ButtonStyle {
    let paper: Color, ink: Color
    @Environment(\.accessibilityReduceMotion) private var still

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(ink)
            .background {
                HStack(spacing: 0) {
                    ink.opacity(0.28).frame(width: 4).padding(.leading, 8)
                    Spacer(minLength: 0)
                    ink.opacity(0.28).frame(width: 4).padding(.trailing, 8)
                }
                .background(paper)
            }
            .contentShape(Rectangle())
            .offset(x: configuration.isPressed && !still ? 12 : 0)
            .opacity(configuration.isPressed && still ? 0.8 : 1)
            .animation(.snappy(duration: 0.16), value: configuration.isPressed)
    }
}

/// The paper one, face down at the bottom of the pile. It's too big for the page, near enough.
private struct Flat: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(Stock.blue.opacity(configuration.isPressed ? 0.6 : 1))
            .contentShape(Rectangle())
            .background(alignment: .bottomTrailing) {
                ZStack(alignment: .bottomTrailing) {
                    Stock.cream.paper
                    // The edges of the pages.
                    VStack(alignment: .trailing, spacing: 4) {
                        ForEach([54, 47, 40], id: \.self) { Stock.blue.opacity(0.22).frame(width: $0, height: 2) }
                    }
                    .padding(.bottom, 6)
                }
                .padding(.horizontal, -12)
            }
    }
}
