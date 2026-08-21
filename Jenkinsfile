pipeline {
    agent any

    environment {
        // Node.js environment & Build variables
        NODE_ENV = 'production'
        // NEXT_PUBLIC_API_URL dapat disesuaikan dengan domain backend production
        // NEXT_PUBLIC_API_URL = 'http://api.pos-seadoo-safari-samosir.zulfiansyah404.cloud/api'
    }

    stages {
        stage('Checkout') {
            steps {
                // Tarik kode dari repositori GitHub frontend
                // Pastikan branch (main/master) dan credentialsId sudah sesuai dengan konfigurasi Jenkins Anda
                git branch: 'main', credentialsId: 'git', url: 'git@github.com:Revolusi-Abadi/pos-seadoo-safari-samosir-frontend.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                // Menginstall dependensi menggunakan npm ci (clean install) atau npm install
                sh 'npm ci'
            }
        }

        stage('Type Check & Lint') {
            steps {
                // Validasi TypeScript compiler untuk memastikan tidak ada type error sebelum build
                sh 'npm run typecheck'
            }
        }

        stage('Build Next.js') {
            steps {
                // Melakukan kompilasi bundle Next.js production
                sh 'npm run build'
            }
        }

        // (Opsional) Tahap Deployment menggunakan PM2 / Systemd service
        // stage('Deploy / Reload Service') {
        //     steps {
        //         // Contoh reload process Next.js menggunakan PM2
        //         // sh 'pm2 restart pos-frontend || pm2 start npm --name "pos-frontend" -- run start'
        //     }
        // }
    }

    post {
        success {
            echo 'Build Frontend Next.js berhasil!'
        }
        failure {
            echo 'Build Frontend Next.js gagal. Silakan cek log Jenkins.'
        }
        cleanup {
            // Membersihkan temporary file jika diperlukan
            cleanWs notFailBuild: true
        }
    }
}
