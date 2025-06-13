import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Screen = (): JSX.Element => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-[448px] border-0 shadow-none">
        <CardContent className="p-0">
          <div className="flex flex-col items-center space-y-6">
            {/* Logo */}
            <div className="flex items-center justify-center w-20 h-20 bg-blue-600 rounded-full mt-6">
              <img
                className="w-[21px] h-6"
                alt="Frame"
                src="/figmaAssets/frame.svg"
              />
            </div>

            {/* Headings */}
            <div className="text-center space-y-2">
              <h1 className="font-bold text-3xl text-gray-900 [font-family:'Roboto',Helvetica] tracking-[0]">
                Вход в систему
              </h1>
              <p className="font-normal text-base text-gray-600 [font-family:'Roboto',Helvetica] tracking-[0]">
                Система заказа питания
              </p>
            </div>

            {/* Form */}
            <div className="w-full space-y-6 mt-8">
              {/* Organization field */}
              <div className="space-y-2">
                <Label
                  htmlFor="organization"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Организация
                </Label>
                <Input
                  id="organization"
                  className="h-[47px] rounded-lg border-gray-300"
                />
              </div>

              {/* Employee ID field */}
              <div className="space-y-2">
                <Label
                  htmlFor="employeeId"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Табельный номер
                </Label>
                <div className="flex">
                  <div className="flex items-center justify-center w-[39px] h-[50px] bg-gray-50 rounded-l-lg border border-gray-300 border-r-0">
                    <span className="text-gray-600 text-sm [font-family:'Roboto',Helvetica] tracking-[0]">
                      ---
                    </span>
                  </div>
                  <Input
                    id="employeeId"
                    placeholder="0000"
                    className="h-[50px] rounded-l-none rounded-r-lg border-gray-300 pl-3 [font-family:'Roboto',Helvetica] text-[#adaebc]"
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="font-medium text-sm text-gray-700 [font-family:'Roboto',Helvetica] tracking-[0]"
                >
                  Пароль
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Введите пароль"
                  className="h-[50px] rounded-lg border-gray-300 pl-3 [font-family:'Roboto',Helvetica] text-[#adaebc]"
                />
              </div>

              {/* Login button */}
              <Button className="w-full h-12 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium text-base [font-family:'Roboto',Helvetica] tracking-[0]">
                Войти
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
