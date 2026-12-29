import SwiftUI

/// The office clock. Push the big hand round and the day goes by. Push it back and the day undoes itself.
struct LeafTuesday: View {
    let issue: Issue
    var body: some View {
        Printed(number: 7, big: "a tuesday in 2027.") { Text("robots checked the money overnight. the eleven odd ones are yours.").story().padding(.top, 12) }
    }
}
