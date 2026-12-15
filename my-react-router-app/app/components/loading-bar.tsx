import { useEffect, useState } from "react";
import { useNavigation } from "react-router";

export default function LoadingBar() {
    const navigation = useNavigation();
    const active = navigation.state === "loading" || navigation.state === "submitting";
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (!active) {
            setVisible(false);
            return;
        }
        const t = window.setTimeout(() => setVisible(true), 100);
        return () => window.clearTimeout(t);
    }, [active]);

    return (
        <div
            role="progressbar"
            aria-busy={visible}
            aria-label="页面加载中"
            className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-150 ${
                visible ? "opacity-100" : "opacity-0"
            }`}
        >
            <div className="absolute inset-0 bg-[#ef4444]/20 dark:bg-red-500/20" />
            <div className="loading-bar-fill absolute inset-y-0 left-0 w-1/3 bg-[#ef4444] shadow-[0_0_8px_2px_rgba(239,68,68,0.6)] dark:bg-red-500 dark:shadow-[0_0_8px_2px_rgba(239,68,68,0.5)]" />
        </div>
    );
}