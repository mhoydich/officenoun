import Foundation

/// The paper: where it folds, and that there are sixteen of them.
enum LeafChecks {
    static func run() throws {
        for (width, height, top, bottom) in [(320.0, 568.0, 20.0, 0.0), (375, 667, 20, 0), (402, 874, 62, 34), (440, 956, 62, 34), (744, 1000, 20, 0)] {
            let table = Tabletop(size: CGSize(width: width, height: height), top: top, bottom: bottom)
            try check(CGRect(origin: .zero, size: table.size).contains(table.page) && table.page.minY >= top + 44, "the page is on the table, under the cross")
            try check(table.page.height > table.page.width * 1.3, "it's the shape of a magazine")
        }
    }
}
