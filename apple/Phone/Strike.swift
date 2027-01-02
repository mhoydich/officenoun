import SwiftUI

/// How a lamp comes on. The film's own flicker: a flash, a dip, and then it holds.
struct Strike: CustomAnimation {
    static func level(_ time: TimeInterval) -> Double {
        switch time {
        case ..<0: 0
        case ..<0.05: 0.86 * time / 0.05
        case ..<0.11: 0.86 - 0.58 * (time - 0.05) / 0.06
        case ..<0.5: 0.28 + 0.72 * (1 - pow(1 - (time - 0.11) / 0.39, 2.4))
        default: 1
        }
    }
    static func off(_ time: TimeInterval) -> Double { exp(-max(0, time) / 0.07) }

    func animate<V: VectorArithmetic>(value: V, time: TimeInterval, context: inout AnimationContext<V>) -> V? {
        time < 0.5 ? value.scaled(by: Self.level(time)) : nil
    }
}

extension Animation {
    static func lamp(_ on: Bool) -> Animation { on ? Animation(Strike()) : .easeOut(duration: 0.2) }
}
