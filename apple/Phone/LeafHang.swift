import SwiftUI

/// Two frames, for two people. The second one doesn't know what the first one said.
struct LeafHang: View {
    let issue: Issue
    var body: some View {
        Printed(number: 4, big: "which would you hang?") { Text("don’t ask what they cost.").story().padding(.top, 12) }
    }
}
