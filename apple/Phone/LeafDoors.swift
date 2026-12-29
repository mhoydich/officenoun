import SwiftUI

/// Six doors, and somebody to try them.
struct LeafDoors: View {
    let issue: Issue
    var body: some View {
        Printed(number: 12, big: "six doors.", size: 64) { EmptyView() }
    }
}
