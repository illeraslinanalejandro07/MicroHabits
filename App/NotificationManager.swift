import Foundation
import UserNotifications

enum NotificationManager {
    static func syncReminder(for habit: Habit) {
        let center = UNUserNotificationCenter.current()
        let identifier = "habit-reminder-\(habit.id.uuidString)"
        center.removePendingNotificationRequests(withIdentifiers: [identifier])

        guard habit.reminderEnabled, !habit.isArchived else { return }

        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            guard granted else { return }

            let content = UNMutableNotificationContent()
            content.title = habit.title
            if habit.microTitle.isEmpty {
                content.body = "Un pequeño paso cuenta para mantener tu racha activa."
            } else {
                content.body = "Si hoy fue un día difícil, usa tu rescate: \(habit.microTitle)."
            }
            content.sound = .default

            var components = DateComponents()
            components.hour = habit.reminderHour
            components.minute = habit.reminderMinute

            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: true)
            let request = UNNotificationRequest(identifier: identifier, content: content, trigger: trigger)
            center.add(request)
        }
    }

    static func cancelReminder(for habitID: UUID) {
        let identifier = "habit-reminder-\(habitID.uuidString)"
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [identifier])
    }
}
