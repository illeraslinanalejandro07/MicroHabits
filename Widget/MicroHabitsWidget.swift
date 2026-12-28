import AppIntents
import SwiftData
import SwiftUI
import WidgetKit

struct HabitSnapshot: Identifiable {
    let id: UUID
    let title: String
    let symbolName: String
    let colorHex: String
    let todayStatus: CompletionStatus
    let streak: Int
    let lastSevenDays: [CompletionStatus]
}

struct HabitsEntry: TimelineEntry {
    let date: Date
    let habits: [HabitSnapshot]
}

struct HabitsProvider: TimelineProvider {
    func placeholder(in context: Context) -> HabitsEntry {
        HabitsEntry(date: .now, habits: Self.sampleSnapshots)
    }

    func getSnapshot(in context: Context, completion: @escaping (HabitsEntry) -> Void) {
        let snapshots = fetchSnapshots()
        completion(HabitsEntry(date: .now, habits: snapshots.isEmpty && context.isPreview ? Self.sampleSnapshots : snapshots))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<HabitsEntry>) -> Void) {
        let now = Date.now
        let entry = HabitsEntry(date: now, habits: fetchSnapshots())
        let nextMidnight = now.startOfDay.addingDays(1)
        completion(Timeline(entries: [entry], policy: .after(nextMidnight)))
    }

    private func fetchSnapshots() -> [HabitSnapshot] {
        let context = ModelContext(SharedModelContainer.shared)
        var descriptor = FetchDescriptor<Habit>(
            predicate: #Predicate { !$0.isArchived },
            sortBy: [SortDescriptor(\.sortOrder)]
        )
        descriptor.fetchLimit = 3
        let habits = (try? context.fetch(descriptor)) ?? []

        return habits.map { habit in
            HabitSnapshot(
                id: habit.id,
                title: habit.title,
                symbolName: habit.symbolName,
                colorHex: habit.colorHex,
                todayStatus: habit.status(on: .now),
                streak: habit.currentStreak(),
                lastSevenDays: habit.lastSevenDays()
            )
        }
    }

    static let sampleSnapshots: [HabitSnapshot] = [
        HabitSnapshot(
            id: UUID(),
            title: "Leer",
            symbolName: "book.fill",
            colorHex: "#4F8A6E",
            todayStatus: .full,
            streak: 14,
            lastSevenDays: [.full, .full, .rescue, .full, .full, .none, .full]
        ),
        HabitSnapshot(
            id: UUID(),
            title: "Agua",
            symbolName: "drop.fill",
            colorHex: "#4F63D2",
            todayStatus: .rescue,
            streak: 21,
            lastSevenDays: [.full, .full, .full, .full, .full, .full, .rescue]
        ),
        HabitSnapshot(
            id: UUID(),
            title: "Estirar",
            symbolName: "figure.walk",
            colorHex: "#D96B43",
            todayStatus: .none,
            streak: 5,
            lastSevenDays: [.none, .full, .full, .full, .full, .full, .none]
        )
    ]
}

struct MicroHabitsWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: HabitsEntry

    var body: some View {
        switch family {
        case .systemSmall:
            smallWidget
        case .systemMedium:
            mediumWidget
        case .accessoryCircular:
            lockCircularWidget
        case .accessoryRectangular:
            lockRectangularWidget
        default:
            mediumWidget
        }
    }

    // MARK: - Small (2x2)
    @ViewBuilder
    private var smallWidget: some View {
        if let habit = entry.habits.first {
            let accent = Color(hex: habit.colorHex)
            VStack(spacing: 8) {
                HStack(spacing: 5) {
                    Image(systemName: habit.symbolName)
                        .font(.caption)
                        .foregroundStyle(accent)
                    Text(habit.title)
                        .font(.system(.caption, design: .rounded, weight: .semibold))
                        .lineLimit(1)
                    Spacer(minLength: 2)
                    Text("🔥\(habit.streak)")
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.secondary)
                }

                Spacer(minLength: 0)

                Button(intent: ToggleHabitIntent(habitID: habit.id, mode: "full")) {
                    HabitStatusGlyph(status: habit.todayStatus, color: accent, size: 52)
                }
                .buttonStyle(.plain)

                Spacer(minLength: 0)

                HStack {
                    HStack(spacing: 4) {
                        ForEach(Array(habit.lastSevenDays.enumerated()), id: \.offset) { _, dayStatus in
                            HabitStatusGlyph(status: dayStatus, color: accent, size: 10)
                        }
                    }

                    Spacer(minLength: 4)

                    Button(intent: ToggleHabitIntent(habitID: habit.id, mode: "rescue")) {
                        Text("½")
                            .font(.caption2.weight(.bold))
                            .frame(width: 22, height: 22)
                            .background(habit.todayStatus == .rescue ? accent.opacity(0.22) : Color.secondary.opacity(0.14))
                            .foregroundStyle(habit.todayStatus == .rescue ? accent : .secondary)
                            .clipShape(Circle())
                    }
                    .buttonStyle(.plain)
                }
            }
            .containerBackground(.fill.tertiary, for: .widget)
        } else {
            VStack(spacing: 6) {
                Image(systemName: "sparkles")
                    .foregroundStyle(Color(hex: "#4F8A6E"))
                Text("Añade un microhábito")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
            .containerBackground(.fill.tertiary, for: .widget)
        }
    }

    // MARK: - Medium (4x2)
    private var mediumWidget: some View {
        let completed = entry.habits.filter { $0.todayStatus.isCompleted }.count

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("HOY · \(completed)/\(entry.habits.count)")
                    .font(.caption2.monospacedDigit().weight(.bold))
                    .foregroundStyle(.secondary)
                Spacer()
                Text(entry.date, format: .dateTime.weekday(.abbreviated).day())
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .textCase(.uppercase)
            }

            if entry.habits.isEmpty {
                Spacer()
                Text("Abre MicroHabits para configurar tus 3 microhábitos clave")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity)
                Spacer()
            } else {
                HStack(spacing: 10) {
                    ForEach(entry.habits) { habit in
                        let accent = Color(hex: habit.colorHex)
                        Button(intent: ToggleHabitIntent(habitID: habit.id, mode: "cycle")) {
                            VStack(spacing: 6) {
                                HStack(spacing: 4) {
                                    Image(systemName: habit.symbolName)
                                        .font(.caption2)
                                        .foregroundStyle(accent)
                                    Text("🔥\(habit.streak)")
                                        .font(.caption2.monospacedDigit())
                                        .foregroundStyle(.secondary)
                                }

                                HabitStatusGlyph(status: habit.todayStatus, color: accent, size: 36)

                                Text(habit.title)
                                    .font(.system(.caption2, design: .rounded, weight: .semibold))
                                    .lineLimit(1)
                                    .foregroundStyle(.primary)
                            }
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .padding(.vertical, 8)
                            .padding(.horizontal, 4)
                            .background(Color.primary.opacity(0.045))
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .containerBackground(.fill.tertiary, for: .widget)
    }

    // MARK: - Lock Screen Circular
    private var lockCircularWidget: some View {
        let total = max(entry.habits.count, 1)
        let done = entry.habits.filter { $0.todayStatus.isCompleted }.count

        return Gauge(value: Double(done), in: 0...Double(total)) {
            Text("Hoy")
        } currentValueLabel: {
            Text("\(done)/\(entry.habits.count)")
                .font(.caption2.monospacedDigit().bold())
        }
        .gaugeStyle(.accessoryCircular)
        .containerBackground(.clear, for: .widget)
    }

    // MARK: - Lock Screen Rectangular
    private var lockRectangularWidget: some View {
        VStack(alignment: .leading, spacing: 3) {
            if entry.habits.isEmpty {
                Text("MicroHabits")
                    .font(.caption.bold())
                Text("Sin hábitos activos")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            } else {
                ForEach(entry.habits.prefix(3)) { habit in
                    HStack(spacing: 6) {
                        Text(symbolForLockScreen(habit.todayStatus))
                            .font(.caption2.bold())
                        Text(habit.title)
                            .font(.caption2.weight(.semibold))
                            .lineLimit(1)
                        Spacer(minLength: 2)
                        Text("🔥\(habit.streak)")
                            .font(.caption2.monospacedDigit())
                            .foregroundStyle(.secondary)
                    }
                }
            }
        }
        .containerBackground(.clear, for: .widget)
    }

    private func symbolForLockScreen(_ status: CompletionStatus) -> String {
        switch status {
        case .full: return "●"
        case .rescue: return "◐"
        case .none: return "○"
        }
    }
}

@main
struct MicroHabitsWidget: Widget {
    let kind: String = "MicroHabitsWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: HabitsProvider()) { entry in
            MicroHabitsWidgetView(entry: entry)
        }
        .configurationDisplayName("MicroHabits")
        .description("Marca tus hábitos o activa el modo rescate con un solo toque.")
        .supportedFamilies([
            .systemSmall,
            .systemMedium,
            .accessoryCircular,
            .accessoryRectangular
        ])
    }
}
