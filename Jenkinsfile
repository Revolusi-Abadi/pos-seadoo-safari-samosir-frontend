pipeline {
    agent any

    // environment {
    //     // Node.js environment & Build variables
    //     NODE_ENV = 'production'
    // }

    stages {
        stage('Checkout') {
            steps {
                // Mengambil URL HTTPS dan kredensial otomatis dari konfigurasi Jenkins UI
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                // Menginstall dependensi (npm ci lebih disarankan untuk pipeline CI/CD)
                sh 'npm ci'
            }
        }

        // Catatan: Tahap Type Check & Lint saya hapus karena secara default
        // perintah `npm run build` pada Next.js sudah otomatis melakukan 
        // type checking dan linting sebelum proses kompilasi selesai.

        stage('Build Next.js') {
            steps {
                // Melakukan kompilasi bundle Next.js production
                sh 'npm run build'
            }
        }

        stage('Deploy to Server') {
            steps {
                // 1. Menyalin seluruh file hasil build ke folder deployment permanen.
                // exclude .git agar folder riwayat git tidak ikut tersalin dan membebani server
                sh 'rsync -a --delete --exclude=".git" ./ /opt/pos-frontend/'

                // 2. Pindah ke direktori deployment dan jalankan/restart aplikasi menggunakan PM2
                dir('/opt/pos-frontend') {
                    sh 'pm2 restart pos-frontend || pm2 start npm --name "pos-frontend" -- start'
                }
            }
        }
    }

    post {
        success {
            echo '========================================='
            echo ' SUCCESS: Build Frontend Next.js Berhasil!'
            echo '========================================='
        }
        failure {
            echo '========================================='
            echo ' FAILED: Build Frontend Next.js Gagal.   '
            echo ' Silakan periksa console log di atas.    '
            echo '========================================='
        }
        cleanup {
            // Membersihkan temporary file di workspace Jenkins
            cleanWs notFailBuild: true
        }
    }
}
