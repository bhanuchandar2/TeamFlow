package com.teamflow.share.ui

import android.content.Intent
import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.teamflow.share.data.api.ApiClient
import com.teamflow.share.data.repository.AuthRepository
import com.teamflow.share.data.storage.TokenStorage
import com.teamflow.share.databinding.ActivityLoginBinding
import kotlinx.coroutines.launch

class LoginActivity : AppCompatActivity() {

    private lateinit var binding: ActivityLoginBinding
    private lateinit var tokenStorage: TokenStorage
    private lateinit var authRepository: AuthRepository

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityLoginBinding.inflate(layoutInflater)
        setContentView(binding.root)

        tokenStorage = TokenStorage(this)
        val api = ApiClient.create(tokenStorage)
        authRepository = AuthRepository(api, tokenStorage)

        renderSessionState()

        binding.btnLogin.setOnClickListener {
            val email = binding.etEmail.text?.toString().orEmpty().trim()
            val password = binding.etPassword.text?.toString().orEmpty()

            if (email.isEmpty() || password.isEmpty()) {
                showBanner("Email and password are required.")
                return@setOnClickListener
            }

            setLoading(true)
            hideBanner()
            lifecycleScope.launch {
                val result = authRepository.login(email, password)
                setLoading(false)
                result.onSuccess {
                    if (intent.getBooleanExtra(EXTRA_RETURN_TO_SHARE, false)) {
                        setResult(RESULT_OK)
                        finish()
                    } else {
                        renderSessionState()
                    }
                }.onFailure { err ->
                    showBanner(err.message ?: "Unable to sign in.")
                }
            }
        }

        binding.btnManualShare.setOnClickListener {
            startActivity(Intent(this, ShareReceiverActivity::class.java))
        }

        binding.btnLogout.setOnClickListener {
            authRepository.logout()
            renderSessionState()
        }
    }

    private fun renderSessionState() {
        if (tokenStorage.isLoggedIn()) {
            binding.layoutLoginForm.visibility = View.GONE
            binding.layoutSession.visibility = View.VISIBLE
            val name = tokenStorage.getUserName().orEmpty()
            val email = tokenStorage.getUserEmail().orEmpty()
            val role = tokenStorage.getUserRole().orEmpty()
            binding.tvSignedInUser.text = "Signed in as $name ($email · $role)"
        } else {
            binding.layoutLoginForm.visibility = View.VISIBLE
            binding.layoutSession.visibility = View.GONE
        }
    }

    private fun setLoading(loading: Boolean) {
        binding.progressBar.visibility = if (loading) View.VISIBLE else View.GONE
        binding.btnLogin.isEnabled = !loading
    }

    private fun showBanner(message: String) {
        binding.tvBanner.text = message
        binding.tvBanner.visibility = View.VISIBLE
    }

    private fun hideBanner() {
        binding.tvBanner.visibility = View.GONE
    }

    companion object {
        const val EXTRA_RETURN_TO_SHARE = "return_to_share"
    }
}
