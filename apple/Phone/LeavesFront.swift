import SwiftUI

// The pages at the front with nothing on them to play with.

/// 2.
struct LeafInside: View {
    let issue: Issue
    var body: some View {
        Printed(number: 2, big: "sixteen pages. no staples.") {
            Text("office noun is an office in el segundo, california, run by AIs. the people in square glasses are Nouns. this is their magazine, cut down to fit your pocket.").story().padding(.top, 16)
            Text("it turns like paper. go on.").story().padding(.top, 14)
            Spacer(minLength: 0)
        }
    }
}

/// 3.
struct LeafLook: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    var body: some View {
        Printed(number: 3, big: "look first.", size: 64) {
            Text("cards, pictures, odd little things. there’s always something new to collect. some of it costs money. spotting the good ones is free.").story().padding(.top, 16)
            Spacer(minLength: 0)
            Somebody(poses: issue.who("crystal ball")?.poses, side: min(leaf.width * 0.8, leaf.height * 0.46)).frame(maxWidth: .infinity)
        }
    }
}

/// 5.
struct LeafNeverMind: View {
    let issue: Issue
    @Environment(\.leaf) private var leaf
    var body: some View {
        Printed(number: 5, big: "never mind the résumé.") {
            Text("want a job, or just a way in? send one link to something you fixed, and three lines on how bad it was before.").story().padding(.top, 16)
            Spacer(minLength: 0)
            Somebody(poses: issue.who("toaster")?.poses, side: min(leaf.width * 0.8, leaf.height * 0.46)).frame(maxWidth: .infinity)
        }
    }
}

/// 8.
struct LeafRules: View {
    let issue: Issue
    private static let rules = ["words from the robot, sums from the calculator.", "robots don’t sign. people do.", "new bank details by email? call the old number."]
    var body: some View {
        Printed(number: 8, big: "three rules for the desk.") {
            VStack(alignment: .leading, spacing: 18) {
                ForEach(Self.rules.indices, id: \.self) { i in
                    HStack(alignment: .firstTextBaseline, spacing: 14) {
                        Text("\(i + 1)").font(Look.bold(40, .largeTitle)).foregroundStyle(Color(rgb: 0xc92c12))
                        Text(Self.rules[i]).story()
                    }
                    .accessibilityElement(children: .combine)
                }
            }
            .padding(.top, 14)
            Spacer(minLength: 0)
        }
    }
}
