import SwiftUI

/// A long table with nobody at it yet.
struct LeafSquad: View {
    let issue: Issue
    var body: some View {
        Printed(number: 9, big: "how many is a squad?") { Text("touch a chair.").story().padding(.top, 12) }
    }
}
