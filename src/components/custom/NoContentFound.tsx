export default function NoContentFound({ text = "Nothing here yet" }: { text?: string }) {
    return (
        <div className="flex h-full items-center justify-center py-16 text-center">
            <p className="text-sm text-ink-3">{text}</p>
        </div>
    );
}
