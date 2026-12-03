import Foundation
import Vision
import CoreImage
import AppKit

guard CommandLine.arguments.count >= 3 else {
    fputs("Usage: seg_shirt <input> <output_mask_png>\n", stderr)
    exit(1)
}
let inputURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])

guard let ciImage = CIImage(contentsOf: inputURL) else {
    fputs("Failed to load image\n", stderr)
    exit(1)
}

if #available(macOS 14.0, *) {
    let request = VNGenerateForegroundInstanceMaskRequest()
    let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])
    try handler.perform([request])
    guard let result = request.results?.first else {
        fputs("No foreground instances found\n", stderr)
        exit(1)
    }
    // Find which instance covers the center chest pixel (50% x, 42% y)
    let instanceMap = result.instanceMask
    CVPixelBufferLockBaseAddress(instanceMap, .readOnly)
    let w = CVPixelBufferGetWidth(instanceMap)
    let h = CVPixelBufferGetHeight(instanceMap)
    let bpr = CVPixelBufferGetBytesPerRow(instanceMap)
    let base = CVPixelBufferGetBaseAddress(instanceMap)!.assumingMemoryBound(to: UInt8.self)
    var counts: [Int: Int] = [:]
    for y in (h * 30 / 100)..<(h * 55 / 100) {
        for x in (w * 38 / 100)..<(w * 62 / 100) {
            let inst = Int(base[y * bpr + x])
            if inst > 0 { counts[inst, default: 0] += 1 }
        }
    }
    CVPixelBufferUnlockBaseAddress(instanceMap, .readOnly)

    let targetInstances: IndexSet
    if let best = counts.max(by: { $0.value < $1.value })?.key {
        targetInstances = IndexSet(integer: best)
        print("Selected central garment instance: \(best) (chest hits=\(counts[best] ?? 0), all=\(result.allInstances))")
    } else {
        targetInstances = result.allInstances
    }

    let maskBuffer = try result.generateScaledMaskForImage(forInstances: targetInstances, from: handler)
    let maskCI = CIImage(cvPixelBuffer: maskBuffer)
    let context = CIContext()
    guard let cgMask = context.createCGImage(maskCI, from: maskCI.extent) else {
        fputs("Failed to render mask\n", stderr)
        exit(1)
    }
    let rep = NSBitmapImageRep(cgImage: cgMask)
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        fputs("Failed to encode PNG\n", stderr)
        exit(1)
    }
    try pngData.write(to: outputURL)
    print("Wrote mask \(cgMask.width)x\(cgMask.height)")
} else {
    fputs("macOS 14+ required\n", stderr)
    exit(1)
}
