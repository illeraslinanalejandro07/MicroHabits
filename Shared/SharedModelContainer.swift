import Foundation
import SwiftData

enum SharedModelContainer {
    static let appGroupID = "group.com.illeras.microhabits"

    static let shared: ModelContainer = {
        let schema = Schema([Habit.self, HabitLog.self])
        let configuration: ModelConfiguration

        if FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupID) != nil {
            configuration = ModelConfiguration(
                schema: schema,
                groupContainer: .identifier(appGroupID)
            )
        } else {
            configuration = ModelConfiguration(schema: schema, isStoredInMemoryOnly: true)
        }

        do {
            return try ModelContainer(for: schema, configurations: [configuration])
        } catch {
            fatalError("No se pudo inicializar SharedModelContainer: \(error)")
        }
    }()
}

extension Date {
    var startOfDay: Date {
        Calendar.current.startOfDay(for: self)
    }

    func addingDays(_ days: Int) -> Date {
        Calendar.current.date(byAdding: .day, value: days, to: self) ?? self
    }
}
