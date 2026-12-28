import SwiftData
import SwiftUI

@main
struct MicroHabitsApp: App {
    var body: some Scene {
        WindowGroup {
            TodayView()
        }
        .modelContainer(SharedModelContainer.shared)
    }
}
