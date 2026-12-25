import XCTest
#if SWIFT_PACKAGE
@testable import StudyCore
#endif

final class StudyTests: XCTestCase {
    private func curriculum() throws -> Catalog {
        #if SWIFT_PACKAGE
        let url = URL(fileURLWithPath: #filePath).deletingLastPathComponent()
            .appendingPathComponent("../../../content/courses.json").standardizedFileURL
        return try Catalog(data: Data(contentsOf: url))
        #else
        return try Catalog.load(bundle: Bundle(for: StudyTests.self))
        #endif
    }

    private func withStudyFile(_ test: (StudyFile) throws -> Void) throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: root) }
        try test(StudyFile(url: root.appendingPathComponent("test.json")))
    }

    func testCourseIntegrityAndGraphQuestion() throws {
        let catalog = try curriculum()
        let lesson = try XCTUnwrap(catalog.byID["gnn"])
        XCTAssertTrue(lesson.isCorrect(2))
        XCTAssertFalse(lesson.isCorrect(-1))
        XCTAssertFalse(lesson.isCorrect(0))
        XCTAssertEqual(lesson.options[lesson.answer], "7")
        XCTAssertEqual(catalog.course(for: lesson)?.id, "ml")
        for id in lesson.related { XCTAssertNotNil(catalog.byID[id]) }
    }

    func testRejectEmptyCatalog() {
        XCTAssertThrowsError(try Catalog(data: Data("[]".utf8)))
    }

    func testAtomicRoundTripAndProgress() throws {
        let catalog = try curriculum()
        let course = try XCTUnwrap(catalog.courses.first { $0.id == "ml" })
        try withStudyFile { file in
            var state = try file.read()
            XCTAssertEqual(state.count(in: course), 0)
            state.lastLessonID = "gnn"
            state.setNote("A = (6 + 5) ÷ 2", for: "gnn")
            state.toggleComplete("gnn")
            state.toggleBookmark("gnn")
            state.choices["gnn"] = 2
            XCTAssertEqual(state.count(in: course), 1)
            try file.write(state)
            XCTAssertEqual(try file.read(), state)
            state.toggleComplete("gnn")
            state.toggleBookmark("gnn")
            state.setNote("", for: "gnn")
            try file.write(state)
            let reopened = try file.read()
            XCTAssertNil(reopened.notes["gnn"])
            XCTAssertFalse(reopened.bookmarked.contains("gnn"))
            XCTAssertEqual(reopened.count(in: course), 0)
        }
    }

    func testUnsupportedVersionIsNotOverwritten() throws {
        try withStudyFile { file in
            var future = StudyRecord()
            future.version = 999
            try file.write(StudyRecord())
            let data = try JSONEncoder().encode(future)
            try data.write(to: file.url)
            XCTAssertThrowsError(try file.read())
            XCTAssertEqual(try Data(contentsOf: file.url), data)
        }
    }
}
