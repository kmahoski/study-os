import Foundation

struct Course: Decodable, Identifiable {
    let id: String
    let title: String
    let lessons: [Lesson]
}

struct Lesson: Decodable, Identifiable {
    struct Passage: Decodable {
        let heading: String
        let body: String
        let formula: String?
        let detail: String
    }

    let id: String
    let title: String
    let summary: String
    let sections: [Passage]
    let question: String
    let options: [String]
    let answer: Int
    let why: String
    let related: [String]

    func isCorrect(_ choice: Int) -> Bool {
        options.indices.contains(choice) && choice == answer
    }
}

enum StudyError: LocalizedError {
    case missingCurriculum, invalidCurriculum, invalidVersion, noStorage

    var errorDescription: String? {
        switch self {
        case .missingCurriculum: return "The bundled course file is missing."
        case .invalidCurriculum: return "Check lesson identifiers, section counts, links and answer indices."
        case .invalidVersion: return "The study file requires a different app version. The original file is untouched."
        case .noStorage: return "The application support directory is unavailable."
        }
    }
}

struct Catalog {
    let courses: [Course]
    let lessons: [Lesson]
    let byID: [String: Lesson]

    init(data: Data) throws {
        let courses = try JSONDecoder().decode([Course].self, from: data)
        let lessons = courses.flatMap(\.lessons)
        let ids = Set(lessons.map(\.id))
        guard !courses.isEmpty,
              courses.allSatisfy({ !$0.id.isEmpty && !$0.lessons.isEmpty }),
              Set(courses.map(\.id)).count == courses.count,
              ids.count == lessons.count,
              lessons.allSatisfy({ lesson in
                  !lesson.id.isEmpty && !lesson.sections.isEmpty &&
                      lesson.options.count > 1 && lesson.options.indices.contains(lesson.answer) &&
                      lesson.related.allSatisfy { $0 != lesson.id && ids.contains($0) }
              })
        else { throw StudyError.invalidCurriculum }
        self.courses = courses
        self.lessons = lessons
        byID = Dictionary(uniqueKeysWithValues: lessons.map { ($0.id, $0) })
    }

    func course(for lesson: Lesson) -> Course? {
        courses.first { course in course.lessons.contains { $0.id == lesson.id } }
    }

    static func load(bundle: Bundle = .main) throws -> Catalog {
        guard let url = bundle.url(forResource: "courses", withExtension: "json")
        else { throw StudyError.missingCurriculum }
        return try Catalog(data: Data(contentsOf: url))
    }
}

struct StudyRecord: Codable, Equatable {
    var version = 1
    var lastLessonID: String?
    var completed: Set<String> = []
    var choices: [String: Int] = [:]
    var notes: [String: String] = [:]
    var bookmarked: Set<String> = []

    func count(in course: Course) -> Int {
        course.lessons.filter { completed.contains($0.id) }.count
    }

    mutating func setNote(_ note: String, for id: String) {
        notes[id] = note.isEmpty ? nil : note
    }

    mutating func toggleComplete(_ id: String) {
        if completed.remove(id) == nil { completed.insert(id) }
    }

    mutating func toggleBookmark(_ id: String) {
        if bookmarked.remove(id) == nil { bookmarked.insert(id) }
    }
}

struct StudyFile {
    let url: URL

    static func applicationFile() throws -> StudyFile {
        guard let root = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first
        else { throw StudyError.noStorage }
        return StudyFile(url: root.appendingPathComponent("StudyOS/learning-v1.json"))
    }

    func read() throws -> StudyRecord {
        guard FileManager.default.fileExists(atPath: url.path) else { return StudyRecord() }
        let record = try JSONDecoder().decode(StudyRecord.self, from: Data(contentsOf: url))
        guard record.version == 1 else { throw StudyError.invalidVersion }
        return record
    }

    func write(_ record: StudyRecord) throws {
        guard record.version == 1 else { throw StudyError.invalidVersion }
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try JSONEncoder().encode(record).write(to: url, options: .atomic)
    }
}
