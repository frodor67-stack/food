import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useState } from "react";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

export function InitDatabase() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string>("");

  const initDatabase = async () => {
    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch('/api/init-database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret: 'init-prod-2025' })
      });

      const data = await response.json();

      if (response.ok) {
        setResult(data);
      } else {
        setError(data.message || 'Ошибка инициализации');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка сети');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Инициализация Production БД</CardTitle>
          <CardDescription>
            Загрузить начальные данные в базу данных
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            onClick={initDatabase}
            disabled={loading}
            className="w-full"
            data-testid="button-init-database"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Инициализировать базу данных
          </Button>

          {result && (
            <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                <span className="font-semibold text-green-800 dark:text-green-200">
                  {result.message}
                </span>
              </div>
              <div className="text-sm text-green-700 dark:text-green-300 space-y-1">
                <div>Организаций: {result.organizations}</div>
                <div>Пользователей: {result.users}</div>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                <span className="text-sm font-semibold text-red-800 dark:text-red-200">
                  {error}
                </span>
              </div>
            </div>
          )}

          {result && (
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">
                Данные для входа:
              </p>
              <div className="space-y-2 text-sm">
                <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                  <strong>Администратор:</strong><br />
                  Логин: admin<br />
                  Пароль: admin123
                </div>
                <div className="p-2 bg-gray-50 dark:bg-gray-800 rounded">
                  <strong>Тестовый пользователь:</strong><br />
                  Организация: ООО ИСК<br />
                  Табельный: 5522<br />
                  Пароль: 123456
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
