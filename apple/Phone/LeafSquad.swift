import SwiftUI

/// A long table with nobody at it yet.
struct LeafSquad: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    @Environment(\.dynamicTypeSize) private var type

    var body: some View {
        Printed(number: 9, big: "how many is a squad?") {
            AtMost(height: type.isAccessibilitySize ? .infinity : leaf.height * 0.1) {
                Snug { much in
                    // With the biggest lettering it's as near the table as it can get, or you'd have to choose between them.
                    ZStack(alignment: type.isAccessibilitySize ? .bottomLeading : .topLeading) {
                        // The longest of them's always there, unseen, so the table never moves when what's said about it does.
                        Text(Squad.lines.max { $0.count < $1.count } ?? "").hidden().accessibilityHidden(true)
                        Text(issue.squad.line)
                    }
                    .story(much)
                }
            }
            .padding(.top, 12)
            LongTable(issue: issue).frame(minHeight: type.isAccessibilitySize ? 430 : 0).padding(.horizontal, -Leaf.margin)
        }
    }
}
