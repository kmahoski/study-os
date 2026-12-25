# Working on Study OS

Work only in this repository. It must build from a clean clone with its own lockfile and bundled curriculum. Keep the reader and local study loop usable without credentials or a network account. Never include real notebooks, private briefs, signed artifacts, data exports, unpublished coursework or credentials. No remote writes or releases without the user's explicit instruction.

- Keep the default Study Desk free of artwork, cover images and background scenes. Illustrated is an explicit preference. Test initial load, relaunch, switching back and reset.
- Maintain the sequence of reading, testing an idea, linking a note and revisiting it. Preserve deep links, existing saved data and stable lesson IDs.
- Use strict TypeScript for new web features and native SwiftUI for Mac, iPhone and iPad. Move the current desk to React in small steps with behavior tests. Avoid a wholesale rewrite or a web view wrapper.
- Keep domain logic independent of the interface and test it against synthetic materials. Sanitize user input. Keep optional external access explicit. Never execute imported text.
- Run `npm ci` on a fresh clone, then `npm run check`. Follow `apps/apple/README.md` for native checks. Distinguish a passing model test from a working simulator or device build. Report unavailable tests.
- Stage only reviewed files. Keep generated Apple projects, caches, dependencies, local study stores and personal environment files ignored. Preserve user changes.
