import Foundation
import SwiftData

enum CompletionStatus: Int, Codable, CaseIterable {
    case none = 0
    case rescue = 1
    case full = 2

    var isCompleted: Bool {
        self != .none
    }

    /// Ciclo de toque en el Widget Medium y calendario: Pendiente -> Completo -> Rescate -> Pendiente
    var nextInCycle: CompletionStatus {
        switch self {
        case .none: return .full
        case .full: return .rescue
        case .rescue: return .none
        }
    }

    var label: String {
        switch self {
        case .none: return "Pendiente"
        case .rescue: return "Rescate"
        case .full: return "Completo"
        }
    }
}

@Model
final class Habit {
    var id: UUID
    var title: String
    var microTitle: String
    var symbolName: String
    var colorHex: String
    var weeklyGoalDays: Int
    var reminderEnabled: Bool
    var reminderHour: Int
    var reminderMinute: Int
    var isArchived: Bool
    var sortOrder: Int
    var createdAt: Date

    @Relationship(deleteRule: .cascade, inverse: \HabitLog.habit)
    var logs: [HabitLog] = []

    init(
        title: String,
        microTitle: String = "",
        symbolName: String = "book.fill",
        colorHex: String = "#4F8A6E",
        weeklyGoalDays: Int = 7,
        reminderEnabled: Bool = false,
        reminderHour: Int = 20,
        reminderMinute: Int = 30,
        isArchived: Bool = false,
        sortOrder: Int = 0
    ) {
        self.id = UUID()
        self.title = title
        self.microTitle = microTitle
        self.symbolName = symbolName
        self.colorHex = colorHex
        self.weeklyGoalDays = min(max(weeklyGoalDays, 5), 7)
        self.reminderEnabled = reminderEnabled
        self.reminderHour = reminderHour
        self.reminderMinute = reminderMinute
        self.isArchived = isArchived
        self.sortOrder = sortOrder
        self.createdAt = .now
    }

    func status(on date: Date) -> CompletionStatus {
        let day = date.startOfDay
        return logs.first(where: { $0.date.startOfDay == day })?.status ?? .none
    }

    func setStatus(_ newStatus: CompletionStatus, on date: Date, in context: ModelContext) {
        let day = date.startOfDay
        if let existing = logs.first(where: { $0.date.startOfDay == day }) {
            if newStatus == .none {
                context.delete(existing)
            } else {
                existing.status = newStatus
            }
        } else if newStatus != .none {
            let log = HabitLog(date: day, status: newStatus, habit: self)
            context.insert(log)
        }
    }

    /// Calcula la racha activa respetando el Modo Rescate y los días de descanso semanales configurados.
    func currentStreak(asOf referenceDate: Date = .now) -> Int {
        let today = referenceDate.startOfDay
        let completedDays = Set(logs.filter { $0.status.isCompleted }.map { $0.date.startOfDay })
        guard let earliest = completedDays.min() else { return 0 }

        let allowedRestPerWeek = max(0, 7 - min(max(weeklyGoalDays, 5), 7))
        var cursor = completedDays.contains(today) ? today : today.addingDays(-1)
        var streak = 0

        while cursor >= earliest {
            if completedDays.contains(cursor) {
                streak += 1
            } else {
                let missedInRollingWeek = (0..<7).filter { offset in
                    let candidate = cursor.addingDays(offset)
                    return candidate <= today && !completedDays.contains(candidate)
                }.count

                if missedInRollingWeek > allowedRestPerWeek {
                    break
                }
            }
            cursor = cursor.addingDays(-1)
        }

        return streak
    }

    func bestStreak() -> Int {
        let sortedDays = Array(Set(logs.filter { $0.status.isCompleted }.map { $0.date.startOfDay })).sorted()
        guard !sortedDays.isEmpty else { return 0 }

        let allowedGap = max(0, 7 - min(max(weeklyGoalDays, 5), 7)) + 1
        var best = 1
        var current = 1

        for index in 1..<sortedDays.count {
            let diff = Calendar.current.dateComponents([.day], from: sortedDays[index - 1], to: sortedDays[index]).day ?? 99
            if diff <= allowedGap {
                current += 1
                best = max(best, current)
            } else {
                current = 1
            }
        }
        return max(best, currentStreak())
    }

    func completionRateLast30Days(asOf referenceDate: Date = .now) -> Int {
        let today = referenceDate.startOfDay
        let start = max(createdAt.startOfDay, today.addingDays(-29))
        let totalDays = max(1, (Calendar.current.dateComponents([.day], from: start, to: today).day ?? 0) + 1)
        let completed = (0..<totalDays).filter { offset in
            status(on: today.addingDays(-offset)).isCompleted
        }.count
        return Int(round((Double(completed) / Double(totalDays)) * 100.0))
    }

    func rescueCountLast30Days(asOf referenceDate: Date = .now) -> Int {
        let today = referenceDate.startOfDay
        return (0..<30).filter { offset in
            status(on: today.addingDays(-offset)) == .rescue
        }.count
    }

    func lastSevenDays(asOf referenceDate: Date = .now) -> [CompletionStatus] {
        let today = referenceDate.startOfDay
        return (0..<7).reversed().map { offset in
            status(on: today.addingDays(-offset))
        }
    }
}

@Model
final class HabitLog {
    var date: Date
    var statusRaw: Int
    var habit: Habit?

    var status: CompletionStatus {
        get { CompletionStatus(rawValue: statusRaw) ?? .none }
        set { statusRaw = newValue.rawValue }
    }

    init(date: Date, status: CompletionStatus, habit: Habit) {
        self.date = date.startOfDay
        self.statusRaw = status.rawValue
        self.habit = habit
    }
}
