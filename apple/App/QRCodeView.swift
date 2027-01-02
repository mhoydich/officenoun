import SwiftUI
import CoreImage
import CoreImage.CIFilterBuiltins

struct QRCodeView: View {
    let text: String
    var foreground: Color = .night
    var background: Color = .paper

    private static let gpuContext = CIContext()
    private static let cpuContext = CIContext(options: [.useSoftwareRenderer: true])
    private static let cache: NSCache<NSString, CGImage> = {
        let cache = NSCache<NSString, CGImage>()
        cache.countLimit = 8
        return cache
    }()

    private var qrImage: CGImage? {
        guard !text.isEmpty else { return nil }
        let key = text as NSString
        if let cached = Self.cache.object(forKey: key) { return cached }
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(text.utf8)
        filter.correctionLevel = "M"
        guard let output = filter.outputImage else { return nil }
        let colored = CIFilter.falseColor()
        colored.inputImage = output
        colored.color0 = CIColor(red: 16.0 / 255.0, green: 25.0 / 255.0, blue: 56.0 / 255.0, alpha: 1) // Color.night
        colored.color1 = CIColor(red: 255.0 / 255.0, green: 243.0 / 255.0, blue: 216.0 / 255.0, alpha: 1) // Color.paper
        guard let result = colored.outputImage,
              let cg = Self.gpuContext.createCGImage(result, from: output.extent)
                ?? Self.cpuContext.createCGImage(result, from: output.extent) else { return nil }
        Self.cache.setObject(cg, forKey: key)
        return cg
    }

    var body: some View {
        ZStack {
            background
            if let qrImage {
                Image(decorative: qrImage, scale: 1)
                    .resizable()
                    .interpolation(.none)
                    .scaledToFit()
                    .padding(12)
            } else {
                Image(systemName: "qrcode")
                    .resizable()
                    .scaledToFit()
                    .padding()
                    .foregroundStyle(foreground)
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Room pairing QR code")
    }
}
