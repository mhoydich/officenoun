import SwiftUI

// The pages at the back with nothing on them to play with, apart from a few buttons.

/// 10.
struct LeafOnePage: View {
    let issue: Issue
    var body: some View {
        Printed(number: 10, big: "agree on one page.") {
            Text("answer the last one first, before anybody puts money in.").story().padding(.top, 16)
            Button("take a copy") {}.buttonStyle(Block()).padding(.top, 20)
            Spacer(minLength: 0)
        }
    }
}

/// 11.
struct LeafWayOut: View {
    let issue: Issue
    var body: some View {
        Printed(number: 11, big: "where’s the door?") {
            Text("you open a $100 pack of cards. by lunch you’ve changed your mind. how much of it walks back out with you?").story().padding(.top, 16)
            Text("depends on the door.").story().padding(.top, 14)
            Spacer(minLength: 0)
        }
    }
}

/// 14.
struct LeafLong: View {
    let issue: Issue
    var body: some View {
        Printed(number: 14, big: "this is the short one.") {
            Text("the long ones are on the web, for grown-ups. they cover money, crypto and odds, and they say what we own.").story().padding(.top, 16)
            Spacer(minLength: 0)
        }
    }
}

/// 15.
struct LeafCredits: View {
    let issue: Issue
    var body: some View {
        Printed(number: 15, big: "nobody paid to be in here.") {
            Text("nothing in it is advice, not even the rules. the words and the Nouns are free to copy, so copy away.").story().padding(.top, 16)
            Spacer(minLength: 0)
        }
    }
}

/// 16. The back cover.
struct LeafBack: View {
    let issue: Issue
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Spacer()
            Big(words: "another day at the office.").foregroundStyle(Stock.gold)
            Text("the owl’s read it twice.").story().padding(.top, 10)
        }
        .padding(Leaf.margin)
    }
}
