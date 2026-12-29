import SwiftUI

/// The cover: five stories, and the owl, who's got to it first.
struct LeafCover: View {
    let issue: Issue

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack { Text("office noun quarterly"); Spacer(); Text("issue 01 · winter 2027") }.small().padding(.top, 14)
            Big(words: "the 2027 desk.", size: 84).foregroundStyle(Stock.rose).padding(.top, 20)
            Text("five short guides to work and money.").story().padding(.top, 10)
        }
        .padding(.horizontal, Leaf.margin)
    }
}
