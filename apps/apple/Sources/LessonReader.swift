import SwiftUI

struct LessonReader: View {
    let catalog: Catalog
    let lesson: Lesson
    @EnvironmentObject private var session: LearningSession
    @AppStorage("reader.serif") private var serif = true
    @AppStorage("reader.wide") private var wide = false

    private var finished: Bool { session.record.completed.contains(lesson.id) }
    private var saved: Bool { session.record.bookmarked.contains(lesson.id) }
    private var bodyFont: Font { .system(.body, design: serif ? .serif : .default) }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                Text(lesson.title).font(.system(.largeTitle, design: .serif, weight: .medium))
                    .accessibilityAddTraits(.isHeader)
                Text(lesson.summary).font(.title3).foregroundStyle(.secondary)
                Divider()
                ForEach(lesson.sections.indices, id: \.self) { index in
                    passage(lesson.sections[index])
                    if lesson.id == "gnn" && index == 0 { NeighborMean() }
                }
                Divider()
                AnswerCheck(lesson: lesson)
                Divider()
                Text("My notes").font(.title2).accessibilityAddTraits(.isHeader)
                TextField("Explain the idea in your own words…", text: Binding(
                    get: { session.record.notes[lesson.id] ?? "" },
                    set: { text in session.update { $0.setNote(text, for: lesson.id) } }
                ), axis: .vertical)
                .lineLimit(3...10).textFieldStyle(.roundedBorder)
                Button {
                    session.update { $0.toggleComplete(lesson.id) }
                } label: {
                    Label(finished ? "Reopen lesson" : "Mark complete",
                          systemImage: finished ? "checkmark.circle.fill" : "circle")
                }
                .buttonStyle(.borderedProminent).controlSize(.large)
                if !lesson.related.isEmpty {
                    Divider()
                    Text("Related lessons").font(.title2).accessibilityAddTraits(.isHeader)
                    ForEach(lesson.related, id: \.self) { id in
                        if let other = catalog.byID[id] {
                            NavigationLink(value: other.id) {
                                Label(other.title, systemImage: "link")
                            }
                        }
                    }
                }
            }
            .frame(maxWidth: wide ? 920 : 680, alignment: .leading)
            .padding(24)
        }
        .navigationTitle(catalog.course(for: lesson)?.title ?? "Lesson")
        .toolbar {
            ToolbarItemGroup {
                Button {
                    session.update { $0.toggleBookmark(lesson.id) }
                } label: {
                    Label(saved ? "Remove bookmark" : "Bookmark",
                          systemImage: saved ? "bookmark.fill" : "bookmark")
                }
                Menu {
                    Toggle("Serif text", isOn: $serif)
                    Toggle("Wider column", isOn: $wide)
                } label: {
                    Label("Reading preferences", systemImage: "textformat.size")
                }
            }
        }
        .onAppear { session.update { $0.lastLessonID = lesson.id } }
    }

    @ViewBuilder private func passage(_ part: Lesson.Passage) -> some View {
        Text(part.heading)
            .font(.system(.title2, design: .serif, weight: .medium))
            .accessibilityAddTraits(.isHeader)
        Text(part.body).font(bodyFont).lineSpacing(5).textSelection(.enabled)
        if let formula = part.formula {
            VStack(alignment: .leading, spacing: 8) {
                Text("TeX source").font(.caption).foregroundStyle(.secondary)
                ScrollView(.horizontal) {
                    Text(verbatim: formula).font(.system(.body, design: .monospaced))
                        .fixedSize().textSelection(.enabled).padding(.bottom, 5)
                }
            }
            .padding().background(Color.secondary.opacity(0.075), in: RoundedRectangle(cornerRadius: 10))
        }
        Text(part.detail).font(bodyFont).lineSpacing(5).textSelection(.enabled)
    }
}

struct AnswerCheck: View {
    let lesson: Lesson
    @EnvironmentObject private var session: LearningSession
    private var selection: Int? { session.record.choices[lesson.id] }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Check understanding").font(.title2).accessibilityAddTraits(.isHeader)
            Text(lesson.question).font(.headline)
            ForEach(lesson.options.indices, id: \.self) { index in
                Button {
                    session.update { $0.choices[lesson.id] = index }
                } label: {
                    Label(lesson.options[index], systemImage: index == selection ? "checkmark.circle" : "circle")
                        .frame(maxWidth: .infinity, minHeight: 36, alignment: .leading)
                        .multilineTextAlignment(.leading)
                }
                .buttonStyle(.bordered)
                .accessibilityValue(index == selection ? "Selected" : "Unselected")
            }
            if let selection {
                Text(lesson.isCorrect(selection) ? "Correct" : "Try again").font(.headline)
                Text(lesson.why).lineSpacing(4)
                Button("Reset answer") { session.update { $0.choices[lesson.id] = nil } }
            }
        }
    }
}

struct NeighborMean: View {
    @State private var b = 6.0
    @State private var e = 5.0

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("What reaches station A?").font(.headline)
            Text("Station B · \(Int(b))")
            Slider(value: $b, in: 0...12, step: 1).accessibilityLabel("Station B").accessibilityValue("\(Int(b))")
            Text("Station E · \(Int(e))")
            Slider(value: $e, in: 0...12, step: 1).accessibilityLabel("Station E").accessibilityValue("\(Int(e))")
            Text("Neighbor mean · \((b + e) / 2, specifier: "%.1f")").font(.title3).monospacedDigit()
            Button("Reset example") {
                b = 6
                e = 5
            }
        }
        .padding().background(Color.secondary.opacity(0.075), in: RoundedRectangle(cornerRadius: 12))
    }
}
