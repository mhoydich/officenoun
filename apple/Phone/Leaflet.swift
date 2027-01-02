import SwiftUI

/// A folded paper map of the museum, handed over by the owl.
struct Leaflet: View {
    let museum: Museum
    let visitor: CGImage?
    let go: (Int) -> Void
    let postcards: () -> Void
    let magazine: () -> Void
    let shop: () -> Void
    let help: () -> Void
    let privacy: () -> Void

    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var scrolled = false
    @State private var scrollID: Item?

    private var largeType: Bool { typeSize >= .accessibility1 }
    private var planCols: Int { typeSize >= .accessibility3 ? 2 : 3 }
    private var wallCols: Int { largeType ? 2 : 4 }

    private enum Item: Hashable {
        case masthead, key, plan, empty, wayOut, row(room: Int, base: Int)
    }

    private func items(for gallery: Gallery?) -> [Item] {
        var list: [Item] = [.masthead]
        guard let gallery else { return list + [.empty, .wayOut] }
        if largeType { list.append(.key) }
        list.append(.plan)
        for (room, pics) in gallery.open(from: museum.stop).enumerated() {
            list += stride(from: 0, to: pics.count, by: wallCols).map { .row(room: room, base: $0) }
        }
        return list + [.wayOut]
    }

    var body: some View {
        let gallery = museum.gallery
        let youRoom = (gallery?.room(at: museum.stop).number ?? 1) - 1
        let owlRoom = (gallery?.room(at: museum.owlStop).number ?? 1) - 1
        let youPlace = Round.split(museum.stop).place
        let owlPlace = Round.split(museum.owlStop).place

        ScrollViewReader { proxy in
        VStack(spacing: 0) {
            if !largeType, gallery != nil { topBar(youRoom, youPlace, owlRoom, owlPlace, proxy) }
            ScrollView {
                // Laid out whole, so it can open at the right room without hunting for it. Only the pictures wait to be seen.
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(items(for: gallery), id: \.self) { item in
                        entry(item, gallery: gallery, youRoom: youRoom, youPlace: youPlace,
                              owlRoom: owlRoom, owlPlace: owlPlace, proxy: proxy).id(item)
                    }
                }
                .scrollTargetLayout()
                .padding(.horizontal, 18).padding(.top, 12).padding(.bottom, 32)
            }
            .scrollPosition(id: $scrollID, anchor: .top)
            .coordinateSpace(.named("map"))
        }
        .onAppear {
            openAt(youRoom, proxy)
            _ = PaperPainter.kit // so there's no waiting for the magazine, if you take one
        }
        .onChange(of: museum.gallery != nil) { _, ready in
            if ready { openAt(youRoom, proxy) }
        }
        }
        .background(Look.paper.ignoresSafeArea())
        .environment(\.colorScheme, .light)
        .tint(Look.ink)
    }

    @ViewBuilder
    private func entry(_ item: Item, gallery: Gallery?, youRoom: Int, youPlace: Int,
                       owlRoom: Int, owlPlace: Int, proxy: ScrollViewProxy) -> some View {
        switch item {
        case .masthead: masthead(gallery)
        case .key:
            VStack(alignment: .leading, spacing: 0) {
                keyPair(youRoom, youPlace, owlRoom, owlPlace, proxy).padding(.vertical, 10)
                Rectangle().fill(Look.ink.opacity(0.25)).frame(height: 1)
            }
        case .plan:
            if let gallery { floorPlan(gallery.open(from: museum.stop).count, titles: gallery.titles, youRoom: youRoom, owlRoom: owlRoom, proxy: proxy) }
        case .empty:
            Text("the rooms are still opening.").font(Look.medium(17, .body)).foregroundStyle(Look.pencil).padding(.vertical, 48)
        case .row(let room, let base):
            if let gallery {
                let pics = gallery.rooms[room]
                let row = Array(pics[base..<min(base + wallCols, pics.count)])
                VStack(alignment: .leading, spacing: 0) {
                    if base == 0 {
                        roomHeader(room, count: pics.count, gallery: gallery,
                                   youHere: room == youRoom ? youPlace : nil, owlHere: room == owlRoom ? owlPlace : nil)
                    }
                    pictureRow(room: room, base: base, pictures: row, gallery: gallery,
                               youHere: room == youRoom ? youPlace : nil, owlHere: room == owlRoom ? owlPlace : nil)
                        .padding(.bottom, base + wallCols >= pics.count ? 28 : 16)
                }
                .onGeometryChange(for: Bool.self) { space in
                    let here = space.frame(in: .named("map"))
                    return here.maxY > -500 && here.minY < 1500
                } action: { if $0 { row.forEach(museum.art.thumbnail) } }
            }
        case .wayOut: wayOut
        }
    }

    private func openAt(_ room: Int, _ proxy: ScrollViewProxy) {
        guard !scrolled, let gallery = museum.gallery, gallery.rooms.indices.contains(room) else { return }
        scrolled = true
        let here: Item = museum.rack ? .wayOut : .row(room: room, base: 0)
        museum.rack = false
        scrollID = here
        proxy.scrollTo(here, anchor: .top)
    }

    private func topBar(_ youRoom: Int, _ youPlace: Int, _ owlRoom: Int, _ owlPlace: Int, _ proxy: ScrollViewProxy) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: 6) {
                keyPair(youRoom, youPlace, owlRoom, owlPlace, proxy)
                Spacer(minLength: 4)
                Button { jump(.masthead, proxy) } label: {
                    Text("map").font(Look.medium(15, .subheadline)).foregroundStyle(Look.ink).frame(minWidth: 44, minHeight: 44).contentShape(Rectangle())
                }.accessibilityLabel("building map")
                Button { dismiss() } label: {
                    Text("close").font(Look.medium(15, .subheadline)).foregroundStyle(Look.pencil).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle())
                }.accessibilityLabel("close leaflet")
            }
            .buttonStyle(.plain).padding(.horizontal, 18).padding(.vertical, 6)
            Rectangle().fill(Look.ink).frame(height: 1)
        }.background(Look.paper)
    }

    private func keyPair(_ youRoom: Int, _ youPlace: Int, _ owlRoom: Int, _ owlPlace: Int, _ proxy: ScrollViewProxy) -> some View {
        let layout = typeSize >= .accessibility2 ? AnyLayout(VStackLayout(alignment: .leading, spacing: 6)) : AnyLayout(HStackLayout(spacing: 14))
        return layout {
            legend(visitor, "you", youPlace < 0 ? "door \(youRoom + 1)" : "room \(youRoom + 1)", Look.rust, .row(room: youRoom, base: 0), proxy)
            legend(Cast.owl?.standing, "owl", museum.owlHere ? "with you" : (owlPlace < 0 ? "door \(owlRoom + 1)" : "room \(owlRoom + 1)"), Look.ink, .row(room: owlRoom, base: 0), proxy)
        }
    }

    private func legend(_ image: CGImage?, _ name: String, _ detail: String, _ accent: Color, _ target: Item, _ proxy: ScrollViewProxy) -> some View {
        Button { jump(target, proxy) } label: {
            HStack(spacing: 6) {
                face(image)
                VStack(alignment: .leading, spacing: 0) {
                    HStack(spacing: 4) {
                        Rectangle().fill(accent).frame(width: 7, height: 2)
                        Text(name).font(Look.bold(13, .caption)).foregroundStyle(Look.ink).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    Text(detail).font(Look.medium(12, .caption2)).foregroundStyle(Look.pencil).monospacedDigit().lineLimit(1).minimumScaleFactor(0.6)
                }
            }.frame(minHeight: 44, alignment: .leading).contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityLabel("\(name), \(detail)").accessibilityHint("scroll to room")
    }

    private func masthead(_ gallery: Gallery?) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            Rectangle().fill(Look.ink).frame(height: 2)
            HStack(alignment: .center, spacing: 8) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("office noun").font(Look.bold(26, .title2)).foregroundStyle(Look.ink)
                    Text(gallery.map { $0.open(from: museum.stop) }.map { "\($0.count) rooms · \($0.joined().count) pictures" } ?? "open all night")
                        .font(Look.medium(14, .footnote)).foregroundStyle(Look.pencil)
                }
                Spacer(minLength: 4)
                if largeType || gallery == nil {
                    Button { dismiss() } label: {
                        Text("close").font(Look.medium(16, .body)).foregroundStyle(Look.pencil).frame(minWidth: 44, minHeight: 44, alignment: .trailing).contentShape(Rectangle()).fixedSize()
                    }.buttonStyle(.plain).accessibilityLabel("close leaflet")
                } else {
                    desk
                }
            }.padding(.top, 10).padding(.bottom, 12)
            Rectangle().fill(Look.ink).frame(height: 1)
        }
    }

    private func floorPlan(_ rooms: Int, titles: [Gallery.Title]?, youRoom: Int, owlRoom: Int, proxy: ScrollViewProxy) -> some View {
        let cols = rooms == 4 ? 2 : planCols, rows = (rooms + cols - 1) / cols
        return VStack(alignment: .leading, spacing: 8) {
            Text("floor plan").font(Look.medium(13, .caption)).foregroundStyle(Look.pencil)
            VStack(spacing: 0) {
                ForEach(0..<rows, id: \.self) { row in
                    let reverse = !row.isMultiple(of: 2)
                    HStack(spacing: 0) {
                        ForEach(0..<cols, id: \.self) { col in
                            let index = row * cols + (reverse ? cols - 1 - col : col)
                            if index < rooms {
                                planCell(index, titles?[index].name, total: rooms, cols: cols, row: row, reverse: reverse,
                                         hasYou: index == youRoom, hasOwl: index == owlRoom, proxy: proxy)
                            } else { Color.clear.frame(maxWidth: .infinity) }
                        }
                    }.fixedSize(horizontal: false, vertical: true) // a name can take two lines, and the room beside it's as tall
                }
            }
            Text("one loop, room \(rooms) returns to 1.").font(Look.medium(12, .caption2)).foregroundStyle(Look.pencil)
        }.padding(.top, 14).padding(.bottom, 20)
    }

    private func planCell(_ index: Int, _ name: String?, total: Int, cols: Int, row: Int, reverse: Bool,
                          hasYou: Bool, hasOwl: Bool, proxy: ScrollViewProxy) -> some View {
        let prev = index > 0, next = index < total - 1, start = index % cols == 0, end = index % cols == cols - 1
        let walls = RoomWalls(l: (!reverse && prev && !start) || (reverse && next && !end),
                              r: (!reverse && next && !end) || (reverse && prev && !start),
                              t: prev && start && row > 0, b: next && end)
        return Button { jump(.row(room: index, base: 0), proxy) } label: {
            VStack(alignment: .leading, spacing: 4) {
                Text("\(index + 1)").font(Look.bold(22, .title3)).foregroundStyle(hasYou ? Look.rust : Look.ink).monospacedDigit().lineLimit(1)
                if let name { Text(name).font(Look.medium(14, .footnote)).foregroundStyle(Look.ink).lineLimit(words(name)).minimumScaleFactor(0.5).multilineTextAlignment(.leading) }
                markerBar(hasYou, hasOwl, height: 2).frame(width: 24)
                HStack(spacing: 2) {
                    if hasYou { face(visitor) }
                    if hasOwl { face(Cast.owl?.standing) }
                    Spacer(minLength: 0)
                }.frame(minHeight: 32)
            }
            .padding(.horizontal, 9).padding(.vertical, 8).frame(maxWidth: .infinity, minHeight: 78, maxHeight: name == nil ? nil : .infinity, alignment: .topLeading)
            .overlay { walls.stroke(Look.ink, lineWidth: 0.75) }
            .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityLabel(whereLabel("room \(index + 1)" + (name.map { ", " + $0 } ?? ""), hasYou, hasOwl)).accessibilityHint("scroll to room")
    }

    /// A line for each word of a room's name at the most, so big lettering gets smaller before it breaks one in half.
    private func words(_ name: String?) -> Int? { name.map { $0.split(separator: " ").count } }

    private func roomHeader(_ index: Int, count: Int, gallery: Gallery, youHere: Int?, owlHere: Int?) -> some View {
        let doorStop = gallery.nearest(room: index, place: 0, to: museum.stop) - 1, name = gallery.titles?[index].name
        return VStack(alignment: .leading, spacing: 0) {
            markerBar(youHere != nil, owlHere != nil, height: youHere != nil || owlHere != nil ? 2 : 1, quiet: true)
            Button { go(doorStop) } label: {
                HStack(spacing: 12) {
                    Text("\(index + 1)").font(Look.bold(44, .largeTitle)).foregroundStyle(youHere != nil ? Look.rust : Look.ink).monospacedDigit().lineLimit(1)
                    VStack(alignment: .leading, spacing: 0) {
                        Text(name ?? "door").font(name == nil ? Look.medium(15, .subheadline) : Look.bold(19, .headline)).foregroundStyle(Look.ink).lineLimit(words(name)).minimumScaleFactor(0.5)
                        Text("\(count) pictures").font(Look.medium(12, .caption)).foregroundStyle(Look.pencil).monospacedDigit()
                    }
                    Spacer(minLength: 4)
                    if youHere == -1 { face(visitor) }
                    if owlHere == -1 { face(Cast.owl?.standing) }
                }.padding(.vertical, 8).frame(maxWidth: .infinity, minHeight: 52, alignment: .leading).contentShape(Rectangle())
            }.buttonStyle(.plain).accessibilityLabel(whereLabel("room \(index + 1), " + (name.map { $0 + ", " } ?? "") + "door", youHere == -1, owlHere == -1)).accessibilityHint("walk to door")
        }.padding(.top, 12).background(Look.paper)
    }

    private func pictureRow(room: Int, base: Int, pictures: [Picture], gallery: Gallery, youHere: Int?, owlHere: Int?) -> some View {
        let showFaces = pictures.indices.contains { base + $0 == youHere || base + $0 == owlHere }
        return HStack(alignment: .top, spacing: 12) {
            ForEach(0..<wallCols, id: \.self) { col in
                if col < pictures.count {
                    let place = base + col, picture = pictures[col]
                    pictureCell(picture, room: room, place: place, stop: gallery.nearest(room: room, place: place, to: museum.stop),
                                isYou: place == youHere, isOwl: place == owlHere, showFaces: showFaces)
                } else { Color.clear.frame(maxWidth: .infinity) }
            }
        }
    }

    private func pictureCell(_ picture: Picture, room: Int, place: Int, stop: Int, isYou: Bool, isOwl: Bool, showFaces: Bool) -> some View {
        Button { go(stop) } label: {
            VStack(alignment: .leading, spacing: 5) {
                Color.clear.aspectRatio(1, contentMode: .fit).overlay {
                    if let still = museum.art.still(picture) {
                        Image(decorative: still, scale: 1).resizable().interpolation(.high).aspectRatio(contentMode: .fit)
                    } else {
                        Rectangle().strokeBorder(Look.ink.opacity(0.14), lineWidth: 1).aspectRatio(picture.shape, contentMode: .fit)
                    }
                }
                markerBar(isYou, isOwl, height: isYou || isOwl ? 2 : 0.75, quiet: true, faint: !(isYou || isOwl))
                HStack(alignment: .firstTextBaseline, spacing: 4) {
                    Text("\(place + 1)").font(isYou || isOwl ? Look.bold(12, .caption) : Look.medium(12, .caption))
                        .foregroundStyle(isYou ? Look.rust : (isOwl ? Look.ink : Look.pencil)).monospacedDigit()
                    if isYou || isOwl {
                        Text(isYou && isOwl ? "you · owl" : (isYou ? "you" : "owl"))
                            .font(Look.medium(11, .caption2)).foregroundStyle(isYou ? Look.rust : Look.ink).lineLimit(1).minimumScaleFactor(0.7)
                    }
                    Spacer(minLength: 0)
                }
                // However small a picture is, it's got its maker's name with it.
                if !picture.by.isEmpty { Text(picture.by).font(Look.medium(11, .caption2)).foregroundStyle(Look.pencil).lineLimit(picture.when == nil ? 3 : 6).minimumScaleFactor(0.8).multilineTextAlignment(.leading) }
                if showFaces {
                    HStack(spacing: 2) {
                        if isYou { face(visitor) }
                        if isOwl { face(Cast.owl?.standing) }
                        Spacer(minLength: 0)
                    }.frame(height: 32)
                }
            }.frame(maxWidth: .infinity, minHeight: 44, alignment: .topLeading).contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(whereLabel("\(picture.name)\(picture.by.isEmpty ? "" : ", by \(picture.by)"), room \(room + 1)", isYou, isOwl))
        .accessibilityHint("walk here")
    }

    private var wayOut: some View {
        let layout = largeType ? AnyLayout(VStackLayout(alignment: .leading, spacing: 14)) : AnyLayout(HStackLayout(spacing: 16))
        return VStack(alignment: .leading, spacing: 0) {
            Rectangle().fill(Look.ink).frame(height: 2)
            Text("the way out is through the gift shop").font(Look.medium(13, .caption)).foregroundStyle(Look.pencil).padding(.top, 14)
            layout { shelf(36, "postcards", "free, from el segundo", "take one", "36 free postcards about el segundo, take one", postcards) }.padding(.top, 8).padding(.bottom, 14)
            Rectangle().fill(Look.ink.opacity(0.2)).frame(height: 1)
            layout { shelf(1, "magazine", "free, the winter issue", "take one", "one magazine, free, the winter issue, take one", magazine) }.padding(.vertical, 14)
            Rectangle().fill(Look.ink.opacity(0.2)).frame(height: 1)
            layout { shelf(1, "coin", "not for sale", "flick it", "one coin, not for sale, flick it", shop) }.padding(.top, 14).padding(.bottom, 20)
            Rectangle().fill(Look.ink.opacity(0.2)).frame(height: 1)
            HStack(spacing: 0) { desk; Spacer(minLength: 0) }.padding(.top, 4)
        }.padding(.top, 10)
    }

    @ViewBuilder private func shelf(_ count: Int, _ what: String, _ note: String, _ offer: String, _ spoken: String, _ act: @escaping () -> Void) -> some View {
        HStack(alignment: .center, spacing: 12) {
            // The numbers are all as wide as the widest, so the words line up.
            Text("36").hidden().overlay(alignment: .leading) { Text("\(count)") }.font(Look.bold(44, .largeTitle)).foregroundStyle(Look.ink).monospacedDigit().fixedSize()
            VStack(alignment: .leading, spacing: 1) {
                Text(what).font(Look.bold(19, .headline)).foregroundStyle(Look.ink).lineLimit(1).minimumScaleFactor(0.5)
                Text(note).font(Look.medium(14, .subheadline)).foregroundStyle(Look.pencil)
            }
        }
        if !largeType { Spacer(minLength: 8) }
        Button(action: act) {
            Text("take one").hidden().overlay { Text(offer).fixedSize() }.font(Look.bold(15, .body)).foregroundStyle(Look.paper).padding(.horizontal, 18).frame(minHeight: 44).background(Look.ink)
        }.buttonStyle(.plain).accessibilityLabel(spoken)
    }

    /// Help and privacy, at the front desk and again by the way out.
    private var desk: some View {
        HStack(spacing: 18) {
            Button(action: help) { Text("help").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle()) }
            Button(action: privacy) { Text("privacy").frame(minWidth: 44, minHeight: 44).contentShape(Rectangle()) }
        }.font(Look.medium(15, .subheadline)).foregroundStyle(Look.pencil).buttonStyle(.plain)
    }

    private func jump(_ item: Item, _ proxy: ScrollViewProxy) {
        withAnimation(.easeInOut(duration: 0.25)) { proxy.scrollTo(item, anchor: .top) }
    }

    private func markerBar(_ you: Bool, _ owl: Bool, height: CGFloat, quiet: Bool = false, faint: Bool = false) -> some View {
        Group {
            if you && owl { HStack(spacing: 0) { Look.rust; Look.ink } }
            else if you { Look.rust } else if owl { Look.ink }
            else if quiet { Look.ink.opacity(faint ? 0.18 : 1) } else { Color.clear }
        }.frame(height: height)
    }

    private func face(_ image: CGImage?) -> some View {
        Group { if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none) } else { Color.clear } }
            .frame(width: 32, height: 32).accessibilityHidden(true)
    }

    private func whereLabel(_ base: String, _ you: Bool, _ owl: Bool) -> String {
        ([base] + (you ? ["you are here"] : []) + (owl ? ["the owl is here"] : [])).joined(separator: ", ")
    }
}

/// Thin wall outline with open doorways along connected sides.
private struct RoomWalls: Shape {
    let l, r, t, b: Bool
    func path(in rect: CGRect) -> Path {
        var p = Path(), gap: CGFloat = 14
        func side(_ a: CGPoint, _ z: CGPoint, open: Bool, horiz: Bool) {
            p.move(to: a)
            guard open else { p.addLine(to: z); return }
            let m = CGPoint(x: (a.x + z.x) / 2, y: (a.y + z.y) / 2), d = (horiz ? z.x > a.x : z.y > a.y) ? gap / 2 : -gap / 2
            p.addLine(to: horiz ? CGPoint(x: m.x - d, y: m.y) : CGPoint(x: m.x, y: m.y - d))
            p.move(to: horiz ? CGPoint(x: m.x + d, y: m.y) : CGPoint(x: m.x, y: m.y + d))
            p.addLine(to: z)
        }
        side(CGPoint(x: rect.minX, y: rect.minY), CGPoint(x: rect.maxX, y: rect.minY), open: t, horiz: true)
        side(CGPoint(x: rect.maxX, y: rect.minY), CGPoint(x: rect.maxX, y: rect.maxY), open: r, horiz: false)
        side(CGPoint(x: rect.maxX, y: rect.maxY), CGPoint(x: rect.minX, y: rect.maxY), open: b, horiz: true)
        side(CGPoint(x: rect.minX, y: rect.maxY), CGPoint(x: rect.minX, y: rect.minY), open: l, horiz: false)
        return p
    }
}
