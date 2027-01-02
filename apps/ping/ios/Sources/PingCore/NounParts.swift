// Made by scripts/ping-nouns.mjs from public/office-traits.js (the Nouns art, CC0). Don't change it by hand.

/// The Office Noun's parts as letters: "." is nothing, "0" to "3" are tones from light to dark, and "g", "w" and "k" are noggles.
enum NounParts {
    static let size = 32

    /// A part, cut down to the box it fills. `left` and `top` say where the box sits on the grid.
    struct Part {
        let label: String
        let left: Int
        let top: Int
        let rows: [String]
    }

    static let heads: [Part] = [
        Part(label: "calendar head", left: 5, top: 4, rows: [".11..11..11..11..11..", "001000100010001000100", "000000000000000000000", "030303030303030111110", "000000000000000110110", "000000000000000101010", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000000000000111110", "000000033333300111110", "000000000000000111110", "000000000000000000000"]),
        Part(label: "calculator head", left: 6, top: 5, rows: ["..111111111111111111", "..111111111111111111", "..100001000122222221", "..111111000122222221", "..100001111111111111", "..111111000100010001", "..100001111111111111", "..111111000100010001", "..122221111111111111", "..122221000100010001", "..111111111111111111", "..133333333333333331", "33131333133313131131", "33131113113313131131", "33131313111313131131", "33133333333333333331", "..122222222222222221", "..111111111111111111"]),
        Part(label: "stapler head", left: 4, top: 8, rows: [".......2222222222222....", "....222222222222222222..", "..2222222222222222222222", ".22222222222222222222222", ".22222222222222222222222", ".22222222222222222222222", ".22222222222222222222222", "22222111111111111111111.", "22222211111111111111111.", "2222222.................", "22222222222222222222222.", "222222222222222222222222", "222222222222222222222222"]),
        Part(label: "coffee bean head", left: 8, top: 5, rows: ["....2222.2222....", "..2222233322222..", ".223222333222222.", "22322223332222222", "23222223332222222", "23222223332222222", "23222223332222222", "22222223332222222", "22222223332222222", "22222223332222222", "22222223332222222", "22222223332222222", "22222223332222222", "22223333332222222", "22222223332222222", ".222222333222222.", "..2222233322222..", "....2222.2222...."]),
        Part(label: "cordless phone head", left: 2, top: 10, rows: ["..1111111112222222222222111", "..1111122212002002002222111", "..1121122212002002002222111", "..1111122212222222222222131", "..1111122212002002002222131", "..1212122212002002002222131", "..1111122212002002002222131", "331111122212222222222222131", "331121122212002002002202131", "..1111122212002002002202111", "..1111111112222222222222111"]),
        Part(label: "mailbox head", left: 5, top: 7, rows: [".......22222...........", ".......22222...........", "..........22...........", "222222222222222........", "222222222222222........", "222222222222222........", "222222222222222........", "222222222222222000000..", "222222222222222000020..", "222222222222222000000..", "222222222222222000000..", "222222222222222033330..", "222222222222222000000..", "22222222222222222222222"]),
        Part(label: "computer mouse head", left: 7, top: 3, rows: ["3333333....3333333.....", "3333333....3333333.....", "3333333....3333333.....", "3333333....3333333.....", "3333333....3333333.....", "3333333....3333333.....", "3333333....3333333.....", "..22222222222222.......", "..22222222222222.......", "..22222222222222.......", "..22222222222222.......", "..22222222222222....333", "..22222222222222....333", "..22222222222222....333", "..222222222222222222...", "..222222222222222222...", "..222222220020022222...", "..222222222222222222..."]),
        Part(label: "coffee mug head", left: 2, top: 3, rows: [".........000000..0.......", ".......000....0...00.0...", "......0..000...000.......", ".......00.0..............", ".........................", "...0000000000000000000000", "...0100000000000000000000", ".000100000000000000000000", "00.0100000000000000000000", "0..0100000000000000000000", "0..0100000000000000000000", "00.0100000000000000000000", ".000100000000000000000000", "..0001000000000000000000.", "....01000000000000000000.", ".....010000022220000000..", "......0100000220000000...", ".......01000000000000...."]),
        Part(label: "pencil head", left: 9, top: 3, rows: ["......33......", "......33......", ".....3333.....", ".....3333.....", "....333333....", "....330333....", "...33000333...", "...00000003...", "..0000000000..", "..0000000000..", ".000000000000.", ".000000000000.", "00000000000000", "00000000000000", "00111100000111", "01111110001111", "11122222222111", "11111111111111"]),
        Part(label: "laptop head", left: 5, top: 6, rows: ["2222222222222222222222", "2010000000000000000002", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2222222222222222222222", "2223232323232323232322", "2233333333333333333332", "2232323232323232323222", "2333333333333333333322", "2222222222222222222222"]),
    ]

    static let bodies: [Part] = [
        Part(label: "white body", left: 9, top: 21, rows: ["00000000000000", "00000000000000", "00000000000000", "00000000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000"]),
        Part(label: "gray body", left: 9, top: 21, rows: ["33333333333333", "33333333333333", "33333333333333", "33333333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333"]),
        Part(label: "dark gray body", left: 9, top: 21, rows: ["33333333333333", "33333333333333", "33333333333333", "33333333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333"]),
        Part(label: "ink body", left: 9, top: 21, rows: ["33333333333333", "33333333333333", "33333333333333", "33333333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333"]),
        Part(label: "fog body", left: 9, top: 21, rows: ["11111111111111", "11111111111111", "11111111111111", "11111111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111"]),
        Part(label: "slate body", left: 9, top: 21, rows: ["22222222222222", "22222222222222", "22222222222222", "22222222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222"]),
        Part(label: "ice body", left: 9, top: 21, rows: ["00000000000000", "00000000000000", "00000000000000", "00000000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000", "00.00000000000"]),
        Part(label: "blue body", left: 9, top: 21, rows: ["22222222222222", "22222222222222", "22222222222222", "22222222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222", "22.22222222222"]),
        Part(label: "beige body", left: 9, top: 21, rows: ["11111111111111", "11111111111111", "11111111111111", "11111111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111", "11.11111111111"]),
        Part(label: "brown body", left: 9, top: 21, rows: ["33333333333333", "33333333333333", "33333333333333", "33333333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333", "33.33333333333"]),
    ]

    static let accessories: [Part] = [
        Part(label: "office ID", left: 16, top: 23, rows: ["..0..", "11111", "00000", "00000"]),
        Part(label: "black tie", left: 14, top: 21, rows: ["3333", "0330", "0330", "0330", "0330", "0330", "0330", "0330", "0330", "0330", "0330"]),
        Part(label: "purple tie", left: 14, top: 21, rows: ["2222", "0220", "0220", "0220", "0220", "0220", "0220", "0220", "0220", "0220", "0220"]),
        Part(label: "red tie", left: 15, top: 22, rows: ["22", "22", "..", "22", "22", "22", "22", "22", "22"]),
        Part(label: "pencil pocket", left: 16, top: 23, rows: [".2...", ".0...", "22222"]),
        Part(label: "black shirt", left: 12, top: 21, rows: ["333333333", "33333.333", "33.33..33", "3..31...3", "...33....", "...33....", "...33....", "...33....", "...31....", "...33....", "...33...."]),
        Part(label: "old shirt", left: 9, top: 21, rows: ["22222222222222", "22222222222222", "22221111111222", "22222222222222", "22.22111221222", "22.21222112222", "22.22212222222", "22.21121111222", "22.22222222222", "22.21111111222", "22.22222222222"]),
        Part(label: "sweater", left: 9, top: 24, rows: ["00.000.000.000", "......0...0...", "0...0...0...0.", "00.000.000.000", "0...0...0...0."]),
        Part(label: "glasses print", left: 13, top: 23, rows: ["2222222", "2.22.22", "..22.22", ".......", "2222222", "2.22.22", "..22.22"]),
        Part(label: "copy shirt", left: 13, top: 23, rows: ["11.11.", "1..11.", "11.11.", "......", "11.1.1", "11.11.", "1..1.."]),
        Part(label: "cc shirt", left: 12, top: 23, rows: [".2222222.", "2.......2", "2.22.22.2", "2.2..2..2", "2.22.22.2", "2.......2", ".2222222."]),
        Part(label: "think shirt", left: 14, top: 24, rows: ["000..", "000..", ".....", "..0..", "....0"]),
        Part(label: "lightbulb shirt", left: 14, top: 23, rows: ["0000", "0000", "0000", ".00.", ".11.", ".11."]),
        Part(label: "", left: 0, top: 0, rows: []),
    ]

    static let glasses: [Part] = [
        Part(label: "rose noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "black noggles with red eyes", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "RGB noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gkkkkg.gkkkkg", "ggggkkkkgggkkkkg", "g..gkkkkg.gkkkkg", "g..gkkkkg.gkkkkg", "...gggggg.gggggg"]),
        Part(label: "black noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "blue noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "sky noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "frog green noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "blackout noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gkkkwg.gkkkwg", "ggggkkkwgggkkkwg", "g..gkkkkg.gkkkkg", "g..gkkkkg.gkkkkg", "...gggggg.gggggg"]),
        Part(label: "green-blue noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "light gray noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "guava noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "honey noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "magenta noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "orange noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "pink-purple noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "red noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "smoke noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "teal noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "watermelon noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "yellow-orange noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "yellow noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "deep teal noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
        Part(label: "grass noggles", left: 7, top: 11, rows: ["...gggggg.gggggg", "...gwwkkg.gwwkkg", "ggggwwkkgggwwkkg", "g..gwwkkg.gwwkkg", "g..gwwkkg.gwwkkg", "...gggggg.gggggg"]),
    ]
}
