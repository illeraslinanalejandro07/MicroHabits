import SwiftData
import SwiftUI
import WidgetKit

struct HabitDetailView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Environment(\.colorScheme) private var colorScheme

    let habit: Habit

    @State private var displayedMonth: Date = Date.now.startOfDay
    @State private var showEditSheet = false
    @State private var showDeleteConfirm = false

    private var accent: Color {
        Color(hex: habit.colorHex)
    }

    private var cardFill: Color {
        colorScheme == .dark ? Color(hex: "#18181B") : Color.white
    }

    private var backgroundFill: Color {
        colorScheme == .dark ? Color(hex: "#0E0E10") : Color(hex: "#FAFAF8")
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                headerBanner
                statsGrid
                calendarCard
                legendRow
                managementButtons
            }
            .padding(18)
        }
        .background(backgroundFill.ignoresSafeArea())
        .navigationTitle(habit.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Editar") {
                    showEditSheet = true
                }
            }
        }
        .sheet(isPresented: $showEditSheet) {
            HabitFormView(habitToEdit: habit, nextSortOrder: habit.sortOrder)
        }
        .confirmationDialog(
            "¿Eliminar este microhábito y todo su historial?",
            isPresented: $showDeleteConfirm,
            titleVisibility: .visible
        ) {
            Button("Eliminar definitivamente", role: .destructive) {
                NotificationManager.cancelReminder(for: habit.id)
                context.delete(habit)
                try? context.save()
                WidgetCenter.shared.reloadAllTimelines()
                dismiss()
            }
            Button("Cancelar", role: .cancel) {}
        }
    }

    private var headerBanner: some View {
        HStack(spacing: 14) {
            ZStack {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .fill(accent.opacity(0.16))
                    .frame(width: 50, height: 50)
                Image(systemName: habit.symbolName)
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(accent)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text(habit.title)
                    .font(.system(.title3, design: .rounded, weight: .bold))
                if !habit.microTitle.isEmpty {
                    Text("Modo rescate: \(habit.microTitle)")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Text("Meta flexible: \(habit.weeklyGoalDays) días / semana")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer()
        }
        .padding(16)
        .background(cardFill)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private var statsGrid: some View {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
            statTile(title: "Racha actual", value: "🔥 \(habit.currentStreak()) d")
            statTile(title: "Mejor racha", value: "\(habit.bestStreak()) d")
            statTile(title: "Consistencia 30d", value: "\(habit.completionRateLast30Days()) %")
            statTile(title: "Rescates 30d", value: "◐ \(habit.rescueCountLast30Days())")
        }
    }

    private func statTile(title: String, value: String) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
            Text(value)
                .font(.system(.title3, design: .rounded, weight: .bold).monospacedDigit())
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(cardFill)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var calendarCard: some View {
        let days = monthCells(for: displayedMonth)
        let weekdays = ["L", "M", "X", "J", "V", "S", "D"]

        return VStack(spacing: 14) {
            HStack {
                Button {
                    changeMonth(by: -1)
                } label: {
                    Image(systemName: "chevron.left")
                        .font(.subheadline.weight(.semibold))
                }

                Spacer()

                Text(displayedMonth, format: .dateTime.month(.wide).year())
                    .font(.system(.headline, design: .rounded))
                    .textCase(.capitalize)

                Spacer()

                Button {
                    changeMonth(by: 1)
                } label: {
                    Image(systemName: "chevron.right")
                        .font(.subheadline.weight(.semibold))
                }
                .disabled(isCurrentMonth(displayedMonth))
            }

            LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 7), spacing: 10) {
                ForEach(weekdays, id: \.self) { label in
                    Text(label)
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(.secondary)
                }

                ForEach(Array(days.enumerated()), id: \.offset) { _, maybeDate in
                    if let dayDate = maybeDate {
                        dayCell(dayDate)
                    } else {
                        Color.clear.frame(height: 36)
                    }
                }
            }

            Text("Toca cualquier día pasado o de hoy para alternar Completo, Rescate o Pendiente.")
                .font(.caption2)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(16)
        .background(cardFill)
        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
    }

    private func dayCell(_ date: Date) -> some View {
        let isFuture = date > Date.now.startOfDay
        let status = habit.status(on: date)
        let dayNum = Calendar.current.component(.day, from: date)

        return Button {
            guard !isFuture else { return }
            habit.setStatus(status.nextInCycle, on: date, in: context)
            try? context.save()
            WidgetCenter.shared.reloadAllTimelines()
        } label: {
            VStack(spacing: 3) {
                HabitStatusGlyph(status: status, color: accent, size: 24)
                    .opacity(isFuture ? 0.25 : 1.0)
                Text("\(dayNum)")
                    .font(.system(size: 10).monospacedDigit())
                    .foregroundStyle(isFuture ? .tertiary : .secondary)
            }
        }
        .buttonStyle(.plain)
        .disabled(isFuture)
    }

    private var legendRow: some View {
        HStack(spacing: 16) {
            legendItem(status: .full, text: "Completo")
            legendItem(status: .rescue, text: "Rescate (mantiene racha)")
            legendItem(status: .none, text: "Pendiente")
        }
        .font(.caption2)
        .foregroundStyle(.secondary)
        .padding(.horizontal, 4)
    }

    private func legendItem(status: CompletionStatus, text: String) -> some View {
        HStack(spacing: 5) {
            HabitStatusGlyph(status: status, color: accent, size: 12)
            Text(text)
        }
    }

    private var managementButtons: some View {
        VStack(spacing: 10) {
            Button {
                habit.isArchived.toggle()
                NotificationManager.syncReminder(for: habit)
                try? context.save()
                WidgetCenter.shared.reloadAllTimelines()
                dismiss()
            } label: {
                Label(
                    habit.isArchived ? "Restaurar hábito" : "Archivar hábito",
                    systemImage: habit.isArchived ? "tray.and.arrow.up" : "archivebox"
                )
                .font(.subheadline.weight(.medium))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 12)
                .background(cardFill)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            }

            Button(role: .destructive) {
                showDeleteConfirm = true
            } label: {
                Label("Eliminar hábito", systemImage: "trash")
                    .font(.subheadline.weight(.medium))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 12)
            }
        }
        .padding(.top, 6)
    }

    private func changeMonth(by delta: Int) {
        if let updated = Calendar.current.date(byAdding: .month, value: delta, to: displayedMonth) {
            displayedMonth = updated
        }
    }

    private func isCurrentMonth(_ date: Date) -> Bool {
        Calendar.current.isDate(date, equalTo: .now, toGranularity: .month)
    }

    private func monthCells(for reference: Date) -> [Date?] {
        let calendar = Calendar.current
        let components = calendar.dateComponents([.year, .month], from: reference)
        guard
            let firstOfMonth = calendar.date(from: components),
            let range = calendar.range(of: .day, in: .month, for: firstOfMonth)
        else { return [] }

        // Alineación lunes = columna 0
        let weekday = calendar.component(.weekday, from: firstOfMonth) // 1 = dom, 2 = lun...
        let leadingEmpty = (weekday + 5) % 7

        var result: [Date?] = Array(repeating: nil, count: leadingEmpty)
        for day in range {
            if let date = calendar.date(byAdding: .day, value: day - 1, to: firstOfMonth) {
                result.append(date.startOfDay)
            }
        }
        return result
    }
}
