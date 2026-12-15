#include <stdio.h>
#include "control.h"
#include "driver/ledc.h"
#include "esp_check.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

enum { LED_GPIO=18 };
void app_main(void) {
    const ledc_timer_config_t timer = {
        .speed_mode=LEDC_LOW_SPEED_MODE, .duty_resolution=LEDC_TIMER_10_BIT,
        .timer_num=LEDC_TIMER_0, .freq_hz=5000, .clk_cfg=LEDC_AUTO_CLK
    };
    const ledc_channel_config_t channel = {
        .gpio_num=LED_GPIO, .speed_mode=LEDC_LOW_SPEED_MODE, .channel=LEDC_CHANNEL_0,
        .timer_sel=LEDC_TIMER_0, .duty=0, .hpoint=0
    };
    ESP_ERROR_CHECK(ledc_timer_config(&timer));
    ESP_ERROR_CHECK(ledc_channel_config(&channel));
    Gate gate={0};
    const int64_t start=esp_timer_get_time();
    int64_t last_slot=-1;
    unsigned last_duty=0;
    for (;;) {
        const int64_t now=(esp_timer_get_time()-start)/1000;
        const int64_t slot=now/PERIOD_MS*PERIOD_MS;
        if (slot != last_slot) {
            const Sample s=demo_at(slot);
            if (s.seq) (void)accept(&gate, now, s);
            last_slot=slot;
        }
        const Output o=output(&gate,now);
        if (o.duty!=last_duty) {
            ESP_ERROR_CHECK(ledc_set_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0,o.duty));
            ESP_ERROR_CHECK(ledc_update_duty(LEDC_LOW_SPEED_MODE,LEDC_CHANNEL_0));
            last_duty=o.duty;
            printf("ms=%lld modo=%s torque_modelo=%.6f duty=%u\n",(long long)now,o.state,o.torque,o.duty);
        }
        /* O prazo depende do agendamento. LEDC continua autônomo se esta tarefa travar. */
        vTaskDelay(1);
    }
}
