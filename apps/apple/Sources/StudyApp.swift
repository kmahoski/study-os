import SwiftUI

@MainActor
final class LearningSession: ObservableObject {
    @Published private(set) var record = StudyRecord()
    @Published private(set) var unsaved = false
    private(set) var catalog: Catalog?
    private(set) var loadError: String?
    private var file: StudyFile?

    init() {
        do {
            let courses = try Catalog.load()
            let storage = try StudyFile.applicationFile()
            record = try storage.read()
            file = storage
            catalog = courses
        } catch {
            loadError = error.localizedDescription
        }
    }

    func update(_ edit: (inout StudyRecord) -> Void) {
        var copy = record
        edit(&copy)
        guard copy != record else { return }
        record = copy
        save()
    }

    func save() {
        guard let file else { return }
        do {
            try file.write(record)
            unsaved = false
        } catch {
            unsaved = true
        }
    }
}

@main
@MainActor
struct StudyApplication: App {
    @StateObject private var session = LearningSession()

    var body: some Scene {
        WindowGroup {
            if let catalog = session.catalog {
                StudyNavigation(catalog: catalog)
                    .environmentObject(session)
                    .safeAreaInset(edge: .bottom) {
                        if session.unsaved {
                            HStack {
                                Text("Changes are only in memory. Check available storage before closing.")
                                Spacer()
                                Button("Retry") { session.save() }
                            }
                            .padding().background(.regularMaterial)
                        }
                    }
            } else {
                ContentUnavailableView("Unable to open Study OS", systemImage: "book.closed",
                                       description: Text(session.loadError ?? "Check the course file and saved data."))
            }
        }
    }
}
