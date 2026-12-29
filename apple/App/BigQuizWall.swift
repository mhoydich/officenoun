import SwiftUI

/// Light with no edges to it, painted once, off to one side.
struct BigQuizSoft: @unchecked Sendable {
    let lamp: CGImage?, halo: CGImage?
    @MainActor private static var kept: BigQuizSoft?

    @MainActor
    static func made() async -> BigQuizSoft {
        if let kept { return kept }
        let soft = await Task.detached(priority: .userInitiated) { BigQuizSoft(lamp: BigBellsSoft.lamp(), halo: BigBellsSoft.halo()) }.value
        kept = soft
        return soft
    }
}

/// A room in the museum, and the lamp in it. The lamp's the clock: it goes down for fifteen seconds, and what's left at the end is red.
struct BigQuizWall: View {
    /// The paint with the lamp on it, and what it's like right up by the lamp.
    struct Room { let paint: UInt32, near: UInt32 }

    let soft: BigQuizSoft?
    let room: Room
    /// Where the lamp hangs, from the middle, and how long it is.
    let x: CGFloat, wide: CGFloat
    /// How much of it there is.
    let level: Double
    /// Somebody's turned it off, so there's nothing left to be red.
    var out = false
    /// It shakes for the last three.
    var shook: Date?
    var still = false

    /// Eight questions, eight rooms.
    static let rooms = [Room(paint: 0x34589a, near: 0x86a9e4), Room(paint: 0xa2562a, near: 0xf0ac68), Room(paint: 0x1f7383, near: 0x74c8cc), Room(paint: 0x93375f, near: 0xe886a8),
                        Room(paint: 0x34765a, near: 0x86cc9e), Room(paint: 0xa03a38, near: 0xf08e7a), Room(paint: 0x5d428c, near: 0xae90e0), Room(paint: 0x8a5f1c, near: 0xf6cc78)]
    private static let tall: CGFloat = 1300, up: CGFloat = 0.14, bulb: CGFloat = 62, floor: CGFloat = 936 - 540

    var body: some View {
        let low = out ? 0 : max(0, 1 - level / 0.4), far = Big.size.width + Big.spill * 2, foot = Big.size.height - 936 + Big.spill
        ZStack {
            Color(rgb: Horse.mix(room.paint, 0x04050a, 0.9)).frame(width: far, height: Big.size.height + Big.spill * 2)
            BigBellsMoving(since: still ? nil : shook, lasts: 0.7) { age in
                let dip = age.isFinite ? 1 - 0.6 * exp(-age * 7) : 1, swing = age.isFinite ? sin(age * 24) * exp(-age * 5) * 1.6 : 0
                ZStack {
                    light(3100, Self.tall, room.paint).scaleEffect(0.4 + 0.6 * level, anchor: UnitPoint(x: 0.5, y: Self.up)).opacity(level)
                    light(wide * 1.9, 460, room.near).scaleEffect(0.6 + 0.4 * level, anchor: UnitPoint(x: 0.5, y: Self.up)).opacity(0.62 * level)
                    light(1500, 760, 0xff5226).scaleEffect(0.9 - 0.3 * low, anchor: UnitPoint(x: 0.5, y: Self.up)).opacity(0.62 * low * dip)
                    ZStack {
                        BigLamp(width: wide, lit: false).opacity(0.5)
                        BigLamp(width: wide, lit: true).opacity(level * 0.9 + 0.1 * dip)
                        BigLamp(width: wide, lit: true, tint: Color(rgb: 0xff7a3c)).opacity(low * dip)
                    }
                    .overlay(alignment: .top) { Look.brass.opacity(0.35 + 0.35 * level).background(Color(rgb: 0x0c0a0a)).frame(width: 6, height: Big.spill + 26).offset(y: -Big.spill) }
                    .rotationEffect(.degrees(swing), anchor: UnitPoint(x: 0.5, y: -10))
                    .offset(y: Self.bulb - 23 - 540)
                }
                .offset(x: x)
            }
            Look.boards.frame(width: far, height: foot)
                .overlay { Color(rgb: 0x04050a).opacity(0.5 * (1 - level)) }
                .overlay(alignment: .top) {
                    // It gets as far as the floor, while there's enough of it.
                    if let halo = soft?.halo { Image(decorative: halo, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: 0x9a6a42)).frame(width: 2700, height: 460).offset(x: x, y: -230).opacity(0.55 * level) }
                }
                .clipped()
                .overlay(alignment: .top) { Look.edge.opacity(0.3 + 0.4 * level).frame(height: 5) }
                .offset(y: Self.floor + foot / 2)
            // Plaster. Without it, light falling off a dark wall shows up in rings on a good screen.
            if let plaster = Look.plaster { Image(decorative: plaster, scale: 1).resizable(resizingMode: .tile).blendMode(.overlay).opacity(0.1).frame(width: far, height: Big.size.height + Big.spill * 2) }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    @ViewBuilder private func light(_ w: CGFloat, _ h: CGFloat, _ color: UInt32) -> some View {
        if let lamp = soft?.lamp {
            Image(decorative: lamp, scale: 1).resizable().renderingMode(.template).foregroundStyle(Color(rgb: color)).frame(width: w, height: h).offset(y: Self.bulb - h * Self.up + h / 2 - 540)
        }
    }
}
