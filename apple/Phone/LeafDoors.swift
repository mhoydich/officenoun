import SwiftUI

/// Six doors, and somebody to try them.
struct LeafDoors: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        Printed(number: 12, big: "six\u{a0}doors.", size: 64) {
            if type.isAccessibilitySize {
                // The words come after, or they'd be all there was on the page.
                stage.frame(minHeight: 340)
                said(issue.doors.out).padding(.vertical, 16)
            } else {
                AtMost(height: leaf.height * 0.2) {
                    Snug { much in
                        ZStack(alignment: .topLeading) {
                            // There's always room for the longest, so the floor stays where it is.
                            ForEach(Doors.Kind.allCases, id: \.self) { said($0, much).hidden().accessibilityHidden(true) }
                            said(issue.doors.out, much)
                        }
                    }
                }
                stage
            }
        }
    }

    private var stage: some View { DoorStage(issue: issue).padding(.horizontal, -Leaf.margin) }

    private func said(_ kind: Doors.Kind, _ much: CGFloat = 1) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(Doors.names[kind.rawValue]).font(Look.bold(20 * much, .body)).fixedSize(horizontal: false, vertical: true)
            Text(Doors.lines[kind.rawValue]).story(much)
        }
        .accessibilityElement(children: .combine)
    }
}
