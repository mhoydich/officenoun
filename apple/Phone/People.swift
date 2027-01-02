import SwiftUI

/// The night guard. He stays with his picture, so if you walk on he's left behind.
struct Owl: View {
    let museum: Museum
    let plan: Plan
    var body: some View {
        Figure(poses: Cast.owl, side: plan.person, walking: museum.owlWalking && !museum.still, lit: museum.lit(museum.owlStop), asleep: museum.asleep, still: museum.still, hops: true, tries: museum.tries)
            .position(x: plan.owl.midX, y: plan.owl.midY)
    }
}

/// You. Somebody new every day, from midnight in El Segundo.
struct Visitor: View {
    let poses: Cast.Poses?
    let museum: Museum
    let plan: Plan
    /// Being dragged along by a finger.
    var led = false
    var body: some View {
        Figure(poses: poses, side: plan.person, walking: (museum.walking || led) && !museum.still, lit: museum.lit(museum.stop) && !museum.walking, asleep: museum.asleep, still: museum.still, hops: false, hopping: museum.hops)
            .scaleEffect(x: museum.facingBack && museum.walking ? 1 : -1, y: 1)
            .position(x: plan.visitor.midX, y: plan.visitor.midY)
    }
}
