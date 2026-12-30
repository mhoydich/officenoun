import SwiftUI
import UIKit

/// The magazine on the table, with your hands on it.
struct Pages: UIViewControllerRepresentable {
    let issue: Issue
    let breeze: Breeze
    let table: Tabletop
    let still: Bool
    let onGone: () -> Void

    func makeUIViewController(context: Context) -> PageTurner { PageTurner(issue: issue, breeze: breeze) }
    func updateUIViewController(_ turner: PageTurner, context: Context) { turner.set(self, context.environment) }
    static func dismantleUIViewController(_ turner: PageTurner, coordinator: ()) { turner.stop() }
}

/// The real pages: the one you're looking at, and the ones either side of it in case they're next.
/// These are what you touch, and what VoiceOver reads.
final class RealPages: UIView {
    /// Somebody's touched a page where there's nothing to touch.
    var tapped: (CGPoint) -> Void = { _ in }
    /// Somebody who can't see the edges has asked for the next one, or the last one.
    var asked: (Int) -> Void = { _ in }
    /// The one that knows it's being looked at. The rest keep still.
    private(set) var awake: Int?
    private let issue: Issue
    private var looks: Looks?, open: OpenURLAction?
    private var hosts: [Int: UIHostingController<RealPage>] = [:]

    /// The settings that change how a page is printed.
    private struct Looks: Equatable {
        let type: DynamicTypeSize, weight: LegibilityWeight?, contrast: ColorSchemeContrast, still: Bool, dots: CGFloat
        init(_ values: EnvironmentValues) { (type, weight, contrast, still, dots) = (values.dynamicTypeSize, values.legibilityWeight, values.colorSchemeContrast, values.accessibilityReduceMotion, values.displayScale) }
    }

    init(issue: Issue) {
        self.issue = issue
        super.init(frame: .zero)
        clipsToBounds = true
    }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }

    subscript(page: Int) -> UIView? { hosts[page]?.view }
    var pages: Set<Int> { Set(hosts.keys) }

    /// Whether they'd all come out different now.
    func set(_ values: EnvironmentValues) -> Bool {
        let now = Looks(values)
        guard now != looks else { return false }
        (open, looks) = (values.openURL, now)
        for page in hosts.keys { dress(page) }
        return true
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        for one in hosts.values where one.view.frame != bounds { one.view.frame = bounds }
    }

    /// Slides one in at the bottom.
    func slip(_ page: Int, _ turner: UIViewController) {
        guard (1...Issue.count).contains(page), hosts[page] == nil else { return }
        let one = UIHostingController(rootView: dressed(page))
        one.safeAreaRegions = []
        one.view.backgroundColor = .clear
        one.view.frame = bounds
        one.view.isUserInteractionEnabled = false
        one.view.accessibilityElementsHidden = true
        turner.addChild(one)
        insertSubview(one.view, at: 0)
        one.didMove(toParent: turner)
        hosts[page] = one
        one.view.layoutIfNeeded()
    }

    /// Brings one to the top. That's the one you can touch.
    func bring(_ page: Int) {
        guard let top = hosts[page]?.view else { return }
        bringSubviewToFront(top)
        for one in hosts.values {
            one.view.isUserInteractionEnabled = one.view === top
            one.view.accessibilityElementsHidden = one.view !== top
        }
    }

    /// Or nobody, while one's landing on another.
    func wake(_ page: Int?) {
        guard page != awake else { return }
        let before = awake
        awake = page
        for one in [before, page].compactMap(\.self) { dress(one) }
    }

    /// Takes away the ones that aren't next to any of these.
    func clear(around pages: Int...) {
        for (far, one) in hosts where !pages.contains(where: { abs(far - $0) <= 1 }) {
            one.willMove(toParent: nil)
            one.view.removeFromSuperview()
            one.removeFromParent()
            hosts[far] = nil
        }
    }

    private func dress(_ page: Int) { hosts[page]?.rootView = dressed(page) }

    private func dressed(_ page: Int) -> RealPage {
        RealPage(number: page, issue: issue, awake: page == awake, type: looks?.type ?? .large, open: open, tap: { [weak self] in self?.tapped($0) }, turn: { [weak self] in self?.asked($0) })
    }
}

/// A page the way the paper wants it: exactly as big as the paper, and only awake when it's the one you're looking at.
struct RealPage: View {
    let number: Int
    let issue: Issue
    let awake: Bool
    let type: DynamicTypeSize
    let open: OpenURLAction?
    let tap: (CGPoint) -> Void
    let turn: (Int) -> Void

    var body: some View {
        Leaf(number: number, issue: issue)
            .environment(\.onTop, awake)
            .environment(\.cover) { issue.wanted = 1 }
            // Buttons are nearer than this, so they hear about it first.
            .contentShape(Rectangle())
            .onTapGesture(coordinateSpace: .local, perform: tap)
            .accessibilityElement(children: .contain)
            .accessibilityLabel("page \(number) of \(Issue.count)")
            .accessibilityActions {
                if number < Issue.count { Button("next page") { turn(1) } }
                if number > 1 { Button("page back") { turn(-1) } }
            }
            // It says which way the fingers went. To the left is the next one.
            .accessibilityScrollAction { way in
                if way == .leading { turn(1) } else if way == .trailing { turn(-1) }
            }
            // It isn't part of the rest of the app's screen, so it's told the two things it can't see for itself.
            .dynamicTypeSize(type)
            .transformEnvironment(\.openURL) { if let open { $0 = open } }
    }
}

extension UIView {
    /// Whatever in here goes up and down, if anything does.
    var scroller: UIScrollView? {
        if let page = self as? UIScrollView, page.contentSize.height > page.bounds.height + 1 { return page }
        for one in subviews { if let found = one.scroller { return found } }
        return nil
    }
}

extension UIScrollView {
    var isMoving: Bool { isTracking || isDragging || isDecelerating }
}
