package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.shopitem.ShopItemService;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceAccessGuard;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MealPlanServiceTest {

    @Mock
    private RecipeRepository recipeRepository;
    @Mock
    private MealPlanRepository mealPlanRepository;
    @Mock
    private WorkspaceRepository workspaceRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ShopItemService shopItemService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private MealPlanService mealPlanService;

    @BeforeEach
    void setUp() {
        WorkspaceAccessGuard accessGuard = new WorkspaceAccessGuard(workspaceRepository);
        RecipeService recipeService = new RecipeService(
                recipeRepository,
                mealPlanRepository,
                accessGuard,
                userRepository,
                eventPublisher
        );
        mealPlanService = new MealPlanService(
                mealPlanRepository,
                recipeService,
                accessGuard,
                shopItemService,
                eventPublisher
        );
    }

    @Test
    void createMealPlans_whenRecipeBelongsToAnotherUserAndNotShared_throwsForbidden() {
        UUID attackerId = UUID.randomUUID();
        UUID victimId = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();
        UUID victimRecipeId = UUID.randomUUID();

        User attacker = new User("attacker@mail.com", "hash", "Attacker");
        ReflectionTestUtils.setField(attacker, "id", attackerId);
        Workspace attackerWorkspace = new Workspace("Attacker WS", attacker);
        ReflectionTestUtils.setField(attackerWorkspace, "id", workspaceId);

        User victim = new User("victim@mail.com", "hash", "Victim");
        ReflectionTestUtils.setField(victim, "id", victimId);
        Recipe privateRecipe = new Recipe("Secret Soup", victim);
        ReflectionTestUtils.setField(privateRecipe, "id", victimRecipeId);

        LocalDate today = LocalDate.now();
        MealPlanRequest request = new MealPlanRequest(Set.of(today), victimRecipeId, null);

        when(workspaceRepository.findByIdAndMemberId(workspaceId, attackerId)).thenReturn(Optional.of(attackerWorkspace));
        when(mealPlanRepository.countMealsByWorkspaceIdAndDateIn(workspaceId, Set.of(today))).thenReturn(List.of());
        when(recipeRepository.findById(victimRecipeId)).thenReturn(Optional.of(privateRecipe));
        when(mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, victimRecipeId)).thenReturn(false);

        assertThatThrownBy(() -> mealPlanService.createMealPlans(workspaceId, request, attackerId))
                .isInstanceOf(ForbiddenException.class);

        verify(mealPlanRepository, never()).saveAllAndFlush(any());
    }

    @Test
    void updateMealPlan_whenRecipeBelongsToAnotherUserAndNotShared_throwsForbidden() {
        UUID attackerId = UUID.randomUUID();
        UUID victimId = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();
        UUID mealPlanId = UUID.randomUUID();
        UUID victimRecipeId = UUID.randomUUID();

        User attacker = new User("attacker@mail.com", "hash", "Attacker");
        ReflectionTestUtils.setField(attacker, "id", attackerId);
        Workspace attackerWorkspace = new Workspace("Attacker WS", attacker);
        ReflectionTestUtils.setField(attackerWorkspace, "id", workspaceId);

        User victim = new User("victim@mail.com", "hash", "Victim");
        ReflectionTestUtils.setField(victim, "id", victimId);
        Recipe privateRecipe = new Recipe("Secret Cake", victim);
        ReflectionTestUtils.setField(privateRecipe, "id", victimRecipeId);

        LocalDate today = LocalDate.now();
        MealPlan existingPlan = new MealPlan(attackerWorkspace, today);
        ReflectionTestUtils.setField(existingPlan, "id", mealPlanId);

        MealPlanRequest request = new MealPlanRequest(Set.of(today), victimRecipeId, null);

        when(workspaceRepository.existsByIdAndMemberId(workspaceId, attackerId)).thenReturn(true);
        when(mealPlanRepository.findByIdAndWorkspaceId(mealPlanId, workspaceId)).thenReturn(Optional.of(existingPlan));
        when(recipeRepository.findById(victimRecipeId)).thenReturn(Optional.of(privateRecipe));
        when(mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, victimRecipeId)).thenReturn(false);

        assertThatThrownBy(() -> mealPlanService.updateMealPlan(workspaceId, mealPlanId, request, attackerId))
                .isInstanceOf(ForbiddenException.class);

        verify(mealPlanRepository, never()).saveAndFlush(any());
    }

    @Test
    void createMealPlans_whenForeignRecipeIsAlreadySharedInWorkspace_succeeds() {
        UUID memberId = UUID.randomUUID();
        UUID authorId = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();
        UUID sharedRecipeId = UUID.randomUUID();

        User author = new User("author@mail.com", "hash", "Author");
        ReflectionTestUtils.setField(author, "id", authorId);
        User member = new User("member@mail.com", "hash", "Member");
        ReflectionTestUtils.setField(member, "id", memberId);
        Workspace sharedWorkspace = new Workspace("Shared WS", author);
        sharedWorkspace.addMember(member);
        ReflectionTestUtils.setField(sharedWorkspace, "id", workspaceId);

        Recipe sharedRecipe = new Recipe("Shared Goulash", author);
        ReflectionTestUtils.setField(sharedRecipe, "id", sharedRecipeId);

        LocalDate tomorrow = LocalDate.now().plusDays(1);
        MealPlanRequest request = new MealPlanRequest(Set.of(tomorrow), sharedRecipeId, null);

        when(workspaceRepository.findByIdAndMemberId(workspaceId, memberId)).thenReturn(Optional.of(sharedWorkspace));
        when(mealPlanRepository.countMealsByWorkspaceIdAndDateIn(workspaceId, Set.of(tomorrow))).thenReturn(List.of());
        when(recipeRepository.findById(sharedRecipeId)).thenReturn(Optional.of(sharedRecipe));
        when(mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, sharedRecipeId)).thenReturn(true);
        when(mealPlanRepository.saveAllAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        List<MealPlan> result = mealPlanService.createMealPlans(workspaceId, request, memberId);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().getRecipe()).isEqualTo(sharedRecipe);
    }
}
