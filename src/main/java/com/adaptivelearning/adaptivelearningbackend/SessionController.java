package com.adaptivelearning.adaptivelearningbackend;

import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
public class SessionController {

    @Autowired private ConsentService consentService;
    @Autowired private UserRepository userRepository;

    @GetMapping("/api/me")
    public Map<String, Object> me(HttpSession session) {
        Map<String, Object> response = new HashMap<>();

        Object email = session.getAttribute("loggedInUserEmail");
        Object name = session.getAttribute("loggedInUserName");
        Object isAdmin = session.getAttribute("isAdmin");
        boolean admin = isAdmin != null && (Boolean) isAdmin;

        response.put("email", email);
        response.put("name", name);
        response.put("isAdmin", admin);
        // Enrolled study participants can't upload their own handouts; the UI uses this to hide upload controls.
        response.put("isParticipant", !admin && email instanceof String s && consentService.isParticipant(s));
        // Ask-before-replacing-questions setting . Admins never get the warning.
        java.util.Optional<User> student = !admin && email instanceof String s
                ? userRepository.findByEmailIgnoreCase(s) : java.util.Optional.empty();
        boolean warn = !admin && student.map(User::isWarnBeforeReplace).orElse(true);
        response.put("warnBeforeReplace", warn);
        // First-login website tutorial: only students who have not finished or skipped it are shown it.
        response.put("tutorialSeen", admin || student.map(User::isTutorialSeen).orElse(true));

        return response;
    }
}
