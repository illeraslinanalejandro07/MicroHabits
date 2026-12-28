import SwiftData
import SwiftUI
import WidgetKit

struct TodayView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.colorScheme) private var colorScheme
    @Query(sort: \Habit.sortOrder) private var allHabits: [Habit]

    @State private var showYesterday = false
    @State private var showAddSheet = false
    @State private var showArchived = false
    @State private var feedbackCount = 0

    private var activeHabits: [Habit] {
        allHabits.filter { !$0.isArchived }
    }

    private var archivedHabits: [Habit] {
        allHabits.filter { $0.isArchived }
    }

    private var selectedDate: Date {
        showYesterday ? Date.now.startOfDay.addingDays(-1) : Date.now.startOfDay
    }

    private var completedTodayCount: Int {
        activeHabits.filter { $0.status(on: selectedDate).isCompleted }.count
    }

    private var backgroundFill: Color {
        colorScheme == .dark ? Color(hex: "#0E0E10") : Color(hex: "#FAFAF8")
    }

    private var cardFill: Color {
        colorScheme == .dark ? Color(hex: "#18181B") : Color.white
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    summaryHeader

                    if activeHabits.isEmpty {
                        emptyStateCard
                    } else {
                        VStack(spacing: 12) {
                            ForEach(activeHabits) { habit in
                                habitCard(habit)
                            }
                        }
                    }

                    if !archivedHabits.isEmpty {
                        archivedSection
                    }
                }
                .padding(.horizontal, 18)
                .padding(.vertical, 14)
            }
            .background(backgroundFill.ignoresSafeArea())
            .navigationTitle(showYesterday ? "Ayer" : "Hoy")
            .sensoryFeedback(.impact(flexibility: .soft), trigger: feedbackCount)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button {
                        withAnimation(.snappy) {
                            showYesterday.toggle()
                        }
                    } label: {
                        Text(showYesterday ? "Volver a Hoy" : "Editar Ayer")
                            .font(.subheadline.weight(.medium))
                    }
                }

                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        showAddSheet = true
                    } label: {
                        Image(systemName: "plus.circle.fill")
                            .font(.title3)
                    }
                    .accessibilityLabel("Nuevo microhábito")
                }
            }
            .sheet(isPresented: $showAddSheet) {
                HabitFormView(nextSortOrder: allHabits.count)
            }
        }
    }

    private var summaryHeader: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Text(selectedDate, format: .dateTime.weekday(.wide).day().month(.wide))
                    .font(.subheadline.weight(.medium))
                    .foregroundStyle(.secondary)
                    .textCase(.capitalize)

                Spacer()

                if !activeHabits.isEmpty {
                    Text("\(completedTodayCount) / \(activeHabits.count)")
                        .font(.subheadline.monospacedDigit().weight(.bold))
                        .foregroundStyle(.primary)
                }
            }

            if !activeHabits.isEmpty {
                GeometryReader { geo in
                    let ratio = CGFloat(completedTodayCount) / CGFloat(max(activeHabits.count, 1))
                    ZStack(alignment: .leading) {
                        Capsule()
                            .fill(Color.secondary.opacity(0.15))
                        Capsule()
                            .fill(Color(hex: "#4F8A6E"))
                            .frame(width: geo.size.width * ratio)
                            .animation(.snappy, value: completedTodayCount)
                    }
                }
                .frame(height: 6)
            }
        }
    }

    private var emptyStateCard: some View {
        VStack(spacing: 14) {
            Image(systemName: "sparkles")
                .font(.system(size: 34))
                .foregroundStyle(Color(hex: "#4F8A6E"))

            Text("Empieza con 1 a 3 microhábitos")
                .font(.system(.title3, design: .rounded, weight: .semibold))

            Text("Define una meta diaria sencilla y una versión micro de rescate para mantener tu racha viva incluso en los días difíciles.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)

            Button {
                showAddSheet = true
            } label: {
                Text("Crear primer microhábito")
                    .font(.subheadline.weight(.semibold))
                    .padding(.horizontal, 18)
                    .padding(.vertical, 10)
                    .background(Color(hex: "#4F8A6E"))
                    .foregroundStyle(.white)
                    .clipShape(Capsule())
            }
            .padding(.top, 4)
        }
        .padding(26)
        .frame(maxWidth: .infinity)
        .background(cardFill)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.06), lineWidth: 1)
        )
    }

    private func habitCard(_ habit: Habit) -> some View {
        let status = habit.status(on: selectedDate)
        let accent = Color(hex: habit.colorHex)

        return HStack(spacing: 14) {
            NavigationLink {
                HabitDetailView(habit: habit)
            } label: {
                HStack(spacing: 12) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 12, style: .continuous)
                            .fill(accent.opacity(0.14))
                            .frame(width: 42, height: 42)
                        Image(systemName: habit.symbolName)
                            .font(.system(size: 18, weight: .semibold))
                            .foregroundStyle(accent)
                    }

                    VStack(alignment: .leading, spacing: 3) {
                        Text(habit.title)
                            .font(.system(.body, design: .rounded, weight: .semibold))
                            .foregroundStyle(.primary)
                            .lineLimit(1)

                        HStack(spacing: 6) {
                            Text("🔥 \(habit.currentStreak())")
                                .font(.caption.monospacedDigit().weight(.semibold))
                                .foregroundStyle(.secondary)

                            if !habit.microTitle.isEmpty {
                                Text("· Rescate: \(habit.microTitle)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(1)
                            }
                        }
                    }
                    Spacer(minLength: 4)
                }
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)

            // Botón Modo Rescate (½)
            Button {
                updateStatus(for: habit, to: status == .rescue ? .none : .rescue)
            } label: {
                Text("½")
                    .font(.caption.weight(.bold))
                    .frame(width: 32, height: 32)
                    .background(status == .rescue ? accent.opacity(0.22) : Color.secondary.opacity(0.1))
                    .foregroundStyle(status == .rescue ? accent : .secondary)
                    .clipShape(Circle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Marcar rescate para \(habit.title)")

            // Botón Hábito Completo (✓)
            Button {
                updateStatus(for: habit, to: status == .full ? .none : .full)
            } label: {
                HabitStatusGlyph(status: status, color: accent, size: 36)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Marcar completo para \(habit.title)")
        }
        .padding(14)
        .background(cardFill)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.06), lineWidth: 1)
        )
    }

    private var archivedSection: some View {
        DisclosureGroup(
            isExpanded: $showArchived,
            content: {
                VStack(spacing: 8) {
                    ForEach(archivedHabits) { habit in
                        HStack {
                            Image(systemName: habit.symbolName)
                                .foregroundStyle(Color(hex: habit.colorHex))
                            Text(habit.title)
                                .font(.subheadline)
                            Spacer()
                            Button("Restaurar") {
                                habit.isArchived = false
                                NotificationManager.syncReminder(for: habit)
                                try? context.save()
                                WidgetCenter.shared.reloadAllTimelines()
                            }
                            .font(.caption.weight(.semibold))
                        }
                        .padding(12)
                        .background(cardFill)
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                    }
                }
                .padding(.top, 8)
            },
            label: {
                Text("Archivados (\(archivedHabits.count))")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
        )
        .padding(.top, 8)
    }

    private func updateStatus(for habit: Habit, to newStatus: CompletionStatus) {
        withAnimation(.snappy) {
            habit.setStatus(newStatus, on: selectedDate, in: context)
            try? context.save()
            feedbackCount += 1
        }
        WidgetCenter.shared.reloadAllTimelines()
    }
}
