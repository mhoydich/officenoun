import SwiftUI

/// Nothing on it, and a pencil.
struct LeafBlank: View {
    let issue: Issue
    var body: some View {
        Printed(number: 13, big: "left blank on purpose.") { Text("you’ve got a finger.").story().padding(.top, 12) }
    }
}
