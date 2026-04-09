import { Card, CardContent } from "@/components/ui/card";
import { Utensils } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

export default function MaintenancePage() {
    const { logout } = useAuth();

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Card className="max-w-md w-full border-t-4 border-t-orange-500 shadow-xl overflow-hidden">
                <div className="bg-orange-500 p-6 flex justify-center">
                    <div className="relative">
                        <div className="bg-white p-4 rounded-full shadow-lg transform hover:scale-110 transition-transform duration-300">
                            <Utensils className="w-16 h-16 text-orange-500" />
                        </div>
                        {/* Simple represented badge or element */}
                        <div className="absolute -top-2 -right-2 bg-yellow-400 text-slate-900 text-xs font-bold px-2 py-1 rounded-full shadow-md animate-bounce">
                            RECIPE UPDATE
                        </div>
                    </div>
                </div>
                <CardContent className="p-8 text-center space-y-6">
                    <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
                        Шеф-повар обновляет рецепты! 👨‍🍳
                    </h1>

                    <div className="space-y-4 text-slate-600 leading-relaxed">
                        <p className="text-lg font-medium">
                            Сейчас мы проводим небольшие технические работы, чтобы заказывать еду стало еще удобнее и приятнее.
                        </p>
                        <p>
                            Кухня временно закрыта на инвентаризацию. Мы вернемся совсем скоро!
                        </p>
                    </div>

                    <div className="pt-6 border-t border-slate-100 italic text-slate-400 text-sm">
                        Приносим извинения за временные неудобства
                    </div>

                    <div className="pt-2">
                        <Button
                            variant="outline"
                            onClick={() => logout()}
                            className="mt-4"
                        >
                            Выйти из системы
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Decorative Floating Food Icons (Optional/CSS only for "Fun" factor) */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10 opacity-10">
                <div className="absolute top-10 left-10 transform -rotate-12">🍔</div>
                <div className="absolute top-1/4 right-12 transform rotate-45">🍕</div>
                <div className="absolute bottom-20 left-1/3 transform rotate-12">🥗</div>
                <div className="absolute bottom-1/4 right-1/4 transform -rotate-12">🍣</div>
                <div className="absolute top-2/3 right-10 transform rotate-90">🍩</div>
            </div>
        </div>
    );
}
