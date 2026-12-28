import AppIntents
import Foundation
import SwiftData
import WidgetKit

struct ToggleHabitIntent: AppIntent {
    static var title: LocalizedStringResource = "Actualizar microhábito"
    static var description = IntentDescription("Marca un hábito como completo, rescate o pendiente directamente desde el widget.")

    @Parameter(title: "ID del hábito")
    var habitID: String

    /// Modos soportados: "cycle", "full", "rescue"
    @Parameter(title: "Modo")
    var mode: String

    init() {
        self.habitID = ""
        self.mode = "cycle"
    }

    init(habitID: UUID, mode: String = "cycle") {
        self.habitID = habitID.uuidString
        self.mode = mode
    }

    @MainActor
    func perform() async throws -> some IntentResult {
        guard let targetID = UUID(uuidString: habitID) else {
            return .result()
        }

        let context = SharedModelContainer.shared.mainContext
        let descriptor = FetchDescriptor<Habit>(predicate: #Predicate { $0.id == targetID })
        guard let habit = try? context.fetch(descriptor).first else {
            return .result()
        }

        let today = Date.now.startOfDay
        let current = habit.status(on: today)

        let nextStatus: CompletionStatus
        switch mode {
        case "full":
            nextStatus = (current == .full) ? .none : .full
        case "rescue":
            nextStatus = (current == .rescue) ? .none : .rescue
        default:
            nextStatus = current.nextInCycle
        }

        habit.setStatus(nextStatus, on: today, in: context)
        try? context.save()
        WidgetCenter.shared.reloadAllTimelines()
        return .result()
    }
}
