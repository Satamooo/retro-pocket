// Make a QR code PNG with macOS Core Image (no downloads).
// Run: swift tools/make_qr.swift <url> <out.png>
import Foundation
import CoreImage

let args = CommandLine.arguments
guard args.count == 3 else { print("usage: make_qr.swift <url> <out.png>"); exit(1) }
let filter = CIFilter(name: "CIQRCodeGenerator")!
filter.setValue(args[1].data(using: .utf8), forKey: "inputMessage")
filter.setValue("M", forKey: "inputCorrectionLevel")
let qr = filter.outputImage!.transformed(by: CGAffineTransform(scaleX: 12, y: 12))
let pad: CGFloat = 36
let canvas = CGRect(x: 0, y: 0, width: qr.extent.width + pad * 2, height: qr.extent.height + pad * 2)
let white = CIImage(color: CIColor(red: 1, green: 1, blue: 1)).cropped(to: canvas)
let img = qr.transformed(by: CGAffineTransform(translationX: pad, y: pad)).composited(over: white)
let ctx = CIContext()
try! ctx.writePNGRepresentation(of: img, to: URL(fileURLWithPath: args[2]), format: .RGBA8,
                                 colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("wrote \(args[2])")
