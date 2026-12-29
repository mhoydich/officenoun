import SwiftUI

/// Fourteen boxes and a pencil. One cross a day, by the phone's own calendar.
struct LeafFortnight: View {
    let issue: Issue
    var body: some View {
        Printed(number: 6, big: "make one thing in fourteen days.") { Text("the pen’s on the string.").story().padding(.top, 12) }
    }
}
