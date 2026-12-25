import SwiftUI

enum Destination: Hashable {
    case desk
    case subject(String)
    case notes
    case bookmarks
}

extension Course {
    var symbol: String {
        switch id {
        case "ml": return "network"
        case "math": return "sum"
        case "cs": return "terminal"
        case "data": return "chart.xyaxis.line"
        case "ai": return "brain.head.profile"
        default: return "book"
        }
    }

    var color: Color {
        switch id {
        case "ml": return .blue
        case "math": return .teal
        case "cs": return .orange
        case "data": return .purple
        default: return .pink
        }
    }
}

struct StudyNavigation: View {
    let catalog: Catalog
    @EnvironmentObject private var session: LearningSession
    @State private var selection: Destination? = .desk
    @State private var compactColumn = NavigationSplitViewColumn.detail
    @State private var path: [String] = []

    var body: some View {
        NavigationSplitView(preferredCompactColumn: $compactColumn) {
            List(selection: $selection) {
                NavigationLink(value: Destination.desk) { Label("Study desk", systemImage: "rectangle.grid.2x2") }
                NavigationLink(value: Destination.notes) { Label("Notebook", systemImage: "note.text") }
                NavigationLink(value: Destination.bookmarks) { Label("Bookmarks", systemImage: "bookmark") }
                Section("Subjects") {
                    ForEach(catalog.courses) { course in
                        NavigationLink(value: Destination.subject(course.id)) {
                            Label(course.title, systemImage: course.symbol)
                        }
                    }
                }
            }
            .navigationTitle("Study OS")
        } detail: {
            NavigationStack(path: $path) {
                destination
                    .navigationDestination(for: String.self) { id in
                        if let lesson = catalog.byID[id] {
                            LessonReader(catalog: catalog, lesson: lesson)
                                .id(id)
                        }
                    }
            }
        }
        .onChange(of: selection) { _, _ in path.removeAll() }
    }

    @ViewBuilder private var destination: some View {
        switch selection ?? .desk {
        case .desk:
            Desk(catalog: catalog) { id in
                selection = .subject(id)
                compactColumn = .detail
            }
        case .subject(let id):
            if let course = catalog.courses.first(where: { $0.id == id }) {
                LessonList(title: course.title, lessons: course.lessons,
                           emptyMessage: "No lessons in this subject.")
            }
        case .notes:
            LessonList(title: "Notebook", lessons: catalog.lessons.filter { session.record.notes[$0.id] != nil },
                       emptyMessage: "Open a lesson and write a note to start your notebook.", showNotes: true)
        case .bookmarks:
            LessonList(title: "Bookmarks", lessons: catalog.lessons.filter { session.record.bookmarked.contains($0.id) },
                       emptyMessage: "Select the bookmark in a lesson to save it here.")
        }
    }
}

struct Desk: View {
    let catalog: Catalog
    let showCourse: (String) -> Void
    @EnvironmentObject private var session: LearningSession

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 22) {
                if let lesson = catalog.byID[session.record.lastLessonID ?? "gnn"] ?? catalog.lessons.first {
                    VStack(alignment: .leading, spacing: 10) {
                        Text(session.record.lastLessonID == nil ? "FEATURED LESSON" : "CONTINUE STUDYING")
                            .font(.caption.weight(.semibold)).tracking(1.5).foregroundStyle(.secondary)
                        Text(lesson.title).font(.system(.largeTitle, design: .serif, weight: .medium))
                        Text(catalog.course(for: lesson)?.title ?? "").foregroundStyle(.secondary)
                        NavigationLink(value: lesson.id) {
                            Label(session.record.lastLessonID == nil ? "Start lesson" : "Resume lesson",
                                  systemImage: "book")
                        }
                        .buttonStyle(.borderedProminent).controlSize(.large).padding(.top, 6)
                    }
                }
                Divider()
                Text("My subjects").font(.system(.title2, design: .serif, weight: .medium))
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 215), spacing: 14)], spacing: 14) {
                    ForEach(catalog.courses) { course in
                        Button {
                            showCourse(course.id)
                        } label: {
                            CourseTile(course: course, completed: session.record.count(in: course))
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(24).frame(maxWidth: 980, alignment: .leading)
        }
        .navigationTitle("Study desk")
    }
}

struct CourseTile: View {
    let course: Course
    let completed: Int

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Image(systemName: course.symbol).font(.title2).foregroundStyle(course.color).accessibilityHidden(true)
            Text(course.title).font(.headline)
            Text("\(completed) of \(course.lessons.count) lessons").font(.subheadline).foregroundStyle(.secondary)
            ProgressView(value: Double(completed), total: Double(course.lessons.count))
                .tint(course.color).accessibilityHidden(true)
        }
        .frame(maxWidth: .infinity, alignment: .leading).padding(18)
        .background(Color.secondary.opacity(0.075), in: RoundedRectangle(cornerRadius: 14))
        .contentShape(Rectangle()).accessibilityElement(children: .combine)
    }
}

struct LessonList: View {
    let title: String
    let lessons: [Lesson]
    let emptyMessage: String
    var showNotes = false
    @EnvironmentObject private var session: LearningSession
    @State private var query = ""

    private var matches: [Lesson] {
        lessons.filter {
            query.isEmpty || $0.title.localizedCaseInsensitiveContains(query) ||
                $0.summary.localizedCaseInsensitiveContains(query) ||
                (session.record.notes[$0.id] ?? "").localizedCaseInsensitiveContains(query)
        }
    }

    var body: some View {
        List(matches) { lesson in
            NavigationLink(value: lesson.id) {
                VStack(alignment: .leading, spacing: 6) {
                    Label(lesson.title, systemImage: session.record.completed.contains(lesson.id)
                          ? "checkmark.circle.fill" : "book")
                        .font(.headline)
                    Text(showNotes ? (session.record.notes[lesson.id] ?? "") : lesson.summary)
                        .foregroundStyle(.secondary).lineLimit(3)
                }.padding(.vertical, 6)
            }
        }
        .overlay {
            if matches.isEmpty {
                ContentUnavailableView(lessons.isEmpty ? "Nothing here yet" : "No matches",
                                       systemImage: "text.magnifyingglass",
                                       description: Text(lessons.isEmpty ? emptyMessage : "Try another search."))
            }
        }
        .navigationTitle(title)
        .searchable(text: $query, prompt: "Find a lesson or note")
    }
}
