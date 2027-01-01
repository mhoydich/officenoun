import PingCore
import UIKit
#if canImport(DeclaredAgeRange) && !targetEnvironment(simulator)
import DeclaredAgeRange
#endif

/// The phone's side of AgeSignal. It needs Configuration/Ping.entitlements on the app, and "Declared Age Range"
/// switched on for the bundle ID by a signed-in person, or signing fails.
///
/// Older versions of iOS don't have the framework. Everything used here is newer than they are, so the linker loads
/// it only where it exists. Tools/archive.sh checks that, because the app wouldn't start on those phones otherwise.
extension AgeSignal {
    /// Nothing over the app: no alert, no sheet, no page of Apple's.
    static var clear: Bool { glass.map { $0.presentedViewController == nil } ?? false }

    private static var glass: UIViewController? {
        UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }?.keyWindow?.rootViewController
    }

    #if canImport(DeclaredAgeRange) && !targetEnvironment(simulator)
    /// Nil before iOS 26.2, which has no way to say whether a law applies.
    static let onThisPhone: AgeSignal? = {
        guard #available(iOS 26.2, *) else { return nil }
        let build = Bundle.main.object(forInfoDictionaryKey: "CFBundleVersion") as? String ?? ""
        let folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first ?? FileManager.default.temporaryDirectory
        return AgeSignal(phone: Phone(lawApplies: { await lawApplies() }, ask: { try await ask() }),
                         memory: .standard, folder: folder,
                         edition: "\(UIDevice.current.systemVersion) (\(build))")
    }()

    /// Apple has two ways to say so, and either will do. One failing mustn't hide the other's yes.
    @available(iOS 26.2, *)
    private nonisolated static func lawApplies() async -> Bool {
        if #available(iOS 26.4, *),
           let features = try? await AgeRangeService.shared.requiredRegulatoryFeatures,
           features.contains(.declaredAgeRangeRequired) { return true }
        return await (try? AgeRangeService.shared.isEligibleForAgeFeatures) ?? false
    }

    /// 13, 16 and 18 are California's own brackets.
    @available(iOS 26.2, *)
    private static func ask() async throws {
        guard let glass else { throw CancellationError() }
        try await ask(over: glass)
    }

    @available(iOS 26.2, *)
    private nonisolated static func ask(over glass: UIViewController) async throws {
        _ = try await AgeRangeService.shared.requestAgeRange(ageGates: 13, 16, 18, in: glass)
    }
    #else
    /// The simulator has no age to give, and an older Xcode doesn't know the question.
    static let onThisPhone: AgeSignal? = nil
    #endif
}
