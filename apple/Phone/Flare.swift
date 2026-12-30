import SwiftUI

/// Light pouring out of the lamp, as much as there's room for.
struct Glare: View {
    let spot: Spot
    var body: some View {
        RadialGradient(colors: [Color(rgb: 0xfff0c4), Color(rgb: 0xffb84e).opacity(0.45), .clear], center: UnitPoint(x: (spot.lamp.x - spot.glass.minX) / spot.glass.width, y: spot.lamp.y / spot.size.height), startRadius: 6, endRadius: spot.size.height * 0.8)
            .blendMode(.plusLighter)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// The lamp being pleased for you.
struct Flare: View {
    let spot: Spot
    let flares: Int
    let still: Bool
    var body: some View {
        Glare(spot: spot).keyframeAnimator(initialValue: 0.0, trigger: flares) { light, much in light.opacity(much) } keyframes: { _ in
            KeyframeTrack {
                LinearKeyframe(still ? 0.3 : 1, duration: still ? 0.25 : 0.05)
                LinearKeyframe(still ? 0.3 : 0.92, duration: 0.09)
                LinearKeyframe(0, duration: 0.62, timingCurve: .easeOut)
            }
        }
    }
}

/// The lamp can tell what's coming. It gets brighter on the way to the floor, and darker on the way to the ceiling.
struct Swell: View {
    let desk: Reception
    let spot: Spot
    var body: some View {
        ZStack {
            Glare(spot: spot).opacity(max(0, desk.lean) * 0.4)
            Color.black.opacity(max(0, -desk.lean) * 0.5)
        }
        .animation(.easeOut(duration: desk.lean == 0 ? 0.35 : 0.12), value: desk.lean)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The light drops a little with each of his steps.
struct Dip: View {
    let beat: Int?
    let still: Bool
    var body: some View {
        Color.black
            .keyframeAnimator(initialValue: 0.0, trigger: beat) { dark, much in dark.opacity(much) } keyframes: { _ in
                KeyframeTrack {
                    LinearKeyframe(beat == nil || still ? 0 : 0.42, duration: 0.05)
                    LinearKeyframe(0, duration: 0.5, timingCurve: .easeOut)
                }
            }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}
