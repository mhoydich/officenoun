import SwiftUI

/// The winter issue, picked up off the rack and put down in the light. You turn it like paper.
struct Magazine: View {
    let breeze: Breeze
    let onDone: () -> Void
    @State private var issue: Issue

    init(folder: URL, roster: Roster, breeze: Breeze, page: Int = 1, onDone: @escaping () -> Void) {
        self.breeze = breeze
        self.onDone = onDone
        _issue = State(initialValue: Issue(folder: folder, roster: roster, page: page))
    }

    var body: some View {
        GeometryReader { space in
            let whole = CGSize(width: space.size.width, height: space.size.height + space.safeAreaInsets.top + space.safeAreaInsets.bottom)
            let table = Tabletop(size: whole, top: max(Look.ceiling, space.safeAreaInsets.top), bottom: space.safeAreaInsets.bottom)
            ZStack(alignment: .topLeading) {
                EllipticalGradient(colors: [Color(rgb: 0x4a3424), Color(rgb: 0x140d09)], center: UnitPoint(x: 0.5, y: 0.3), startRadiusFraction: 0, endRadiusFraction: 0.8)
                Leaf(number: issue.page, issue: issue)
                    .environment(\.onTop, true)
                    .frame(width: table.page.width, height: table.page.height)
                    .shadow(color: .black.opacity(0.5), radius: 9, y: 5)
                    .offset(x: table.page.minX, y: table.page.minY)
                HStack(spacing: 0) {
                    edge("Page back", -1)
                    Spacer()
                    edge("Next page", 1)
                }
                .frame(width: table.page.width, height: table.page.height)
                .offset(x: table.page.minX, y: table.page.minY)
                Button(action: onDone) {
                    Image(systemName: "xmark").font(.system(size: 18, weight: .semibold)).foregroundStyle(Look.cream.opacity(0.75)).frame(width: 48, height: 48).contentShape(Rectangle())
                }
                .buttonStyle(Pressed())
                .accessibilityLabel("Back to the museum")
                .position(table.cross)
            }
            .frame(width: whole.width, height: whole.height, alignment: .topLeading)
            .ignoresSafeArea()
        }
        .background(Color.black)
        .onChange(of: issue.wanted) { if let page = issue.wanted { (issue.page, issue.wanted) = (page, nil) } }
        .onChange(of: issue.putBack) { if issue.putBack { onDone() } }
    }

    private func edge(_ what: String, _ way: Int) -> some View {
        Button { issue.page = min(Issue.count, max(1, issue.page + way)) } label: { Color.clear.frame(width: Leaf.margin).contentShape(Rectangle()) }.accessibilityLabel(what)
    }
}
