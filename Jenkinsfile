pipeline {
    agent any

    // GitHub webhook trigger
    triggers {
        githubPush()
    }

    environment {
        IMAGE_NAME       = 'aws-website'
        CONTAINER_NAME   = 'aws-website-container'
        TEST_CONTAINER   = 'aws-website-test'
        BACKUP_CONTAINER = 'aws-website-backup'
        EMAIL_TO         = 'bhagyalakshmip1212@gmail.com'
    }

    stages {

        // 1. Checkout source code from GitHub
        stage('Checkout') {
            steps {
                echo 'Checking out source code from GitHub'
                checkout scm
            }
        }

        // 2. Build Docker image
        stage('Docker Build') {
            steps {
                echo 'Building Docker image'

                sh '''
                    docker build \
                        -t ${IMAGE_NAME}:${BUILD_NUMBER} .

                    docker tag \
                        ${IMAGE_NAME}:${BUILD_NUMBER} \
                        ${IMAGE_NAME}:latest
                '''
            }
        }

        // 3. Test Docker container
        stage('Docker Test') {
            steps {
                echo 'Testing Docker container'

                sh '''
                    set -eu

                    docker rm -f ${TEST_CONTAINER} 2>/dev/null || true

                    docker run -d \
                        --name ${TEST_CONTAINER} \
                        -p 127.0.0.1:18080:80 \
                        ${IMAGE_NAME}:${BUILD_NUMBER}

                    sleep 5

                    curl --fail http://127.0.0.1:18080

                    docker rm -f ${TEST_CONTAINER}
                '''
            }
        }

        // 4. Deploy application container
        stage('Deploy') {
            steps {
                echo 'Deploying website container'

                sh '''
                    set -eu

                    docker rm -f ${BACKUP_CONTAINER} 2>/dev/null || true

                    OLD_EXISTS=false

                    # Keep old container as backup
                    if docker container inspect ${CONTAINER_NAME} >/dev/null 2>&1; then
                        docker stop ${CONTAINER_NAME}
                        docker rename ${CONTAINER_NAME} ${BACKUP_CONTAINER}
                        OLD_EXISTS=true
                    fi

                    # Start new container
                    if docker run -d \
                        --name ${CONTAINER_NAME} \
                        --restart unless-stopped \
                        -p 80:80 \
                        ${IMAGE_NAME}:${BUILD_NUMBER}; then

                        sleep 5

                        # Verify deployment
                        if curl --fail http://127.0.0.1; then

                            echo "Deployment successful"

                            if [ "$OLD_EXISTS" = "true" ]; then
                                docker rm -f ${BACKUP_CONTAINER}
                            fi

                        else
                            echo "Deployment failed. Rolling back."

                            docker rm -f ${CONTAINER_NAME} || true

                            if [ "$OLD_EXISTS" = "true" ]; then
                                docker rename ${BACKUP_CONTAINER} ${CONTAINER_NAME}
                                docker start ${CONTAINER_NAME}
                            fi

                            exit 1
                        fi

                    else
                        echo "Container startup failed. Rolling back."

                        if [ "$OLD_EXISTS" = "true" ]; then
                            docker rename ${BACKUP_CONTAINER} ${CONTAINER_NAME}
                            docker start ${CONTAINER_NAME}
                        fi

                        exit 1
                    fi
                '''
            }
        }

        // 5. Verify website
        stage('Verify Website') {
            steps {
                echo 'Verifying deployed website'

                sh '''
                    curl --fail http://127.0.0.1

                    echo "Running Docker containers:"
                    docker ps

                    echo "Docker images:"
                    docker images ${IMAGE_NAME}
                '''
            }
        }
    }

    // Email notifications and cleanup
    post {

        success {
            echo 'CI/CD pipeline completed successfully!'

            emailext(
                to: "${EMAIL_TO}",
                subject: "SUCCESS: ${JOB_NAME} Build #${BUILD_NUMBER}",
                body: """
                    CI/CD pipeline completed successfully.

                    Project: ${JOB_NAME}
                    Build Number: ${BUILD_NUMBER}
                    Website: http://YOUR_EC2_PUBLIC_IP
                    Jenkins Build: ${BUILD_URL}
                """
            )
        }

        failure {
            echo 'CI/CD pipeline failed.'

            emailext(
                to: "${EMAIL_TO}",
                subject: "FAILED: ${JOB_NAME} Build #${BUILD_NUMBER}",
                body: """
                    CI/CD pipeline failed.

                    Project: ${JOB_NAME}
                    Build Number: ${BUILD_NUMBER}
                    Console Output: ${BUILD_URL}console
                """
            )
        }

        always {
            echo 'Cleaning temporary test container'

            sh '''
                docker rm -f ${TEST_CONTAINER} 2>/dev/null || true
            '''
        }
    }
}
