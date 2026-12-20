package com.mir.homesync.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {

    // Bounded executor for @Async tasks (emails, notifications) to avoid unbounded thread creation
    @Bean(name = "taskExecutor")
    public Executor taskExecutor(
            @Value("${spring.task.execution.shutdown.await-termination:true}") boolean awaitTermination
    ) {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(4);
        executor.setMaxPoolSize(16);
        executor.setQueueCapacity(100);
        executor.setThreadNamePrefix("homesync-async-");
        executor.setWaitForTasksToCompleteOnShutdown(awaitTermination);
        executor.setAwaitTerminationSeconds(awaitTermination ? 10 : 0);
        executor.initialize();
        return executor;
    }
}
